// Agents of plugin providers (Antigravity and others) persist their session as an envelope,
// `plugin:{"version":1,"data":{"sessionId":"<id>"}}`, while ccusage knows only the inner id.
const PLUGIN_PREFIX = "plugin:";

/** The provider's own session id: the inner id of a plugin envelope, other ids unchanged. */
export function providerSessionKey(handle: string | null): string | null {
  if (!handle?.startsWith(PLUGIN_PREFIX)) return handle || null;
  try {
    const envelope = JSON.parse(handle.slice(PLUGIN_PREFIX.length)) as {
      data?: { sessionId?: unknown; conversationId?: unknown };
    };
    const id = envelope.data?.sessionId ?? envelope.data?.conversationId;
    return typeof id === "string" && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}
