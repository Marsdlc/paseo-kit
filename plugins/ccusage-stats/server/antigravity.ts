import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

// Antigravity keeps one SQLite database per conversation at `<data dir>/conversations/<id>.db`;
// ccusage names the session after that id. Every model call is a protobuf row in `gen_metadata`:
//   data.1 (generation)
//     .4  usage: 3 = generated tokens (9 thinking + 10 response), 10 = what ccusage books as output
//     .11 Duration from the request to the first token
//     .12 Duration from the first token to the end of the response
// Fields found by comparing the rows with ccusage's totals and the steps' own timestamps.

/** The data directories ccusage reads; the backup goes last so live data wins. */
function dataDirs(): string[] {
  const configured = (process.env.ANTIGRAVITY_DATA_DIR ?? "")
    .split(",")
    .map((dir) => dir.trim())
    .filter(Boolean);
  if (configured.length) return configured;
  const home = os.homedir();
  return [
    path.join(home, ".gemini", "antigravity"),
    path.join(home, ".gemini", "antigravity-cli"),
    path.join(home, ".gemini", "antigravity-ide"),
    path.join(home, ".gemini", "antigravity-acp"),
    path.join(home, ".gemini", "antigravity-backup"),
    path.join(home, ".config", "antigravity"),
  ];
}

/** The conversation's database; a backup copy only when no live one exists. */
export async function antigravityFile(id: string): Promise<string | null> {
  if (!/^[\w-]+$/.test(id)) return null;
  for (const dir of dataDirs()) {
    const file = path.join(dir, "conversations", `${id}.db`);
    if (await fs.stat(file).then((stat) => stat.isFile(), () => false)) return file;
  }
  return null;
}

/** A WAL database changes in its `-wal` file long before the main file. */
export function antigravityFiles(file: string): string[] {
  return [file, `${file}-wal`];
}

type Field = { number: number; varint?: number; bytes?: Uint8Array };

function readVarint(buffer: Uint8Array, start: number): [number, number] {
  let value = 0;
  let scale = 1;
  let at = start;
  for (;;) {
    if (at >= buffer.length) throw new Error("truncated varint");
    const byte = buffer[at++]!;
    value += (byte & 0x7f) * scale;
    if (byte < 0x80) return [value, at];
    scale *= 128;
  }
}

function fields(buffer: Uint8Array): Field[] {
  const out: Field[] = [];
  let at = 0;
  while (at < buffer.length) {
    const [key, next] = readVarint(buffer, at);
    at = next;
    const number = Math.floor(key / 8);
    const wire = key % 8;
    if (wire === 0) {
      const [varint, after] = readVarint(buffer, at);
      out.push({ number, varint });
      at = after;
    } else if (wire === 2) {
      const [length, after] = readVarint(buffer, at);
      if (after + length > buffer.length) throw new Error("truncated field");
      out.push({ number, bytes: buffer.subarray(after, after + length) });
      at = after + length;
    } else if (wire === 1) {
      at += 8;
    } else if (wire === 5) {
      at += 4;
    } else {
      throw new Error(`unsupported wire type ${wire}`);
    }
  }
  return out;
}

const field = (message: Field[], number: number) => message.find((entry) => entry.number === number);

function durationMs(bytes: Uint8Array | undefined): number {
  if (!bytes) return 0;
  const duration = fields(bytes);
  return (field(duration, 1)?.varint ?? 0) * 1000 + (field(duration, 2)?.varint ?? 0) / 1e6;
}

export interface Generation {
  outputTokens: number;
  durationMs: number;
}

/** One model call, or null when the row has no generation. */
export function parseGeneration(data: Uint8Array): Generation | null {
  const generation = field(fields(data), 1)?.bytes;
  if (!generation) return null;
  const message = fields(generation);
  const usageBytes = field(message, 4)?.bytes;
  const usage = usageBytes ? fields(usageBytes) : [];
  const generated = field(usage, 3)?.varint;
  const response = field(usage, 10)?.varint ?? 0;
  return {
    outputTokens: generated ?? response,
    durationMs: durationMs(field(message, 11)?.bytes) + durationMs(field(message, 12)?.bytes),
  };
}

type Sqlite = typeof import("node:sqlite");

let sqlite: Sqlite | null | undefined;

/** `node:sqlite` ships with Node 22.5+; on older runtimes Antigravity has no speed. */
function loadSqlite(): Sqlite | null {
  if (sqlite === undefined) {
    try {
      sqlite = (process.getBuiltinModule?.("node:sqlite") as Sqlite | undefined) ?? null;
    } catch {
      sqlite = null;
    }
  }
  return sqlite;
}

export function readGenerations(file: string): Generation[] {
  const module = loadSqlite();
  if (!module) throw new Error("node:sqlite is unavailable");
  const database = new module.DatabaseSync(file, { readOnly: true });
  try {
    const rows = database.prepare("SELECT data FROM gen_metadata ORDER BY idx").all();
    const generations: Generation[] = [];
    for (const row of rows) {
      const data = (row as { data?: unknown }).data;
      if (!(data instanceof Uint8Array)) continue;
      try {
        const generation = parseGeneration(data);
        if (generation) generations.push(generation);
      } catch {
        // A row written by a newer Antigravity; skip it rather than the session.
      }
    }
    return generations;
  } finally {
    database.close();
  }
}
