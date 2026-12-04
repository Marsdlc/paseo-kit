import type { PluginCleanup } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import * as ReactNative from "react-native";
import { ghosttyDark, macosLight } from "./client/palettes";

/**
 * Paseo lets only one contributed theme be active, and a theme has a fixed
 * appearance. To follow the system like Paseo's built-in "System" option,
 * "macOS / Ghostty 跟随系统" keeps one stable theme id and re-registers itself
 * with the macOS light or Ghostty dark palette whenever the OS color scheme
 * changes. The app looks the selected theme up by id, so the selection
 * survives the swap.
 */
const AUTO_ID = "macos-ghostty-auto";
const AUTO_NAME = "macOS / Ghostty 跟随系统";

type Scheme = "light" | "dark" | null;

function normalizeScheme(value: unknown): Scheme {
  return value === "light" || value === "dark" ? value : null;
}

function readOsScheme(): Scheme {
  try {
    return normalizeScheme(ReactNative.Appearance.getColorScheme());
  } catch {
    return null;
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

export default function contribute(client: PluginClientContext) {
  const removeLight = client.addTheme(macosLight);
  const removeDark = client.addTheme(ghosttyDark);

  let disposed = false;
  let current: "light" | "dark" | null = null;
  let desiredScheme: Scheme = readOsScheme();
  let removeAuto: PluginCleanup | null = null;
  let swapping: Promise<void> | null = null;
  let dirty = false;

  const targetAppearance = (): "light" | "dark" => {
    if (desiredScheme === "dark") return "dark";
    if (desiredScheme === "light") return "light";
    return current ?? "light";
  };

  const registerAuto = (appearance: "light" | "dark"): PluginCleanup => {
    const palette = appearance === "dark" ? ghosttyDark : macosLight;
    return client.addTheme({ ...palette, id: AUTO_ID, name: AUTO_NAME });
  };

  const swapOnce = async (): Promise<void> => {
    if (disposed) return;
    const next = targetAppearance();
    if (current === next && removeAuto) return;

    const previousRemove = removeAuto;
    const previousAppearance = current;
    if (previousRemove) {
      // Keep synchronous remover + addTheme in the same turn so the host can batch them.
      const pending = previousRemove();
      if (isThenable(pending)) await pending;
      removeAuto = null;
      current = null;
    }

    if (disposed) return;

    try {
      removeAuto = registerAuto(next);
      current = next;
    } catch {
      if (previousAppearance) {
        try {
          removeAuto = registerAuto(previousAppearance);
          current = previousAppearance;
        } catch {
          // Ignore restore failure.
        }
      }
    }
  };

  const scheduleSwap = (): Promise<void> => {
    dirty = true;
    if (swapping) return swapping;
    swapping = (async () => {
      try {
        while (dirty && !disposed) {
          dirty = false;
          await swapOnce();
        }
      } finally {
        swapping = null;
      }
    })();
    return swapping;
  };

  void scheduleSwap();

  let subscription: { remove(): void } | null = null;
  try {
    subscription = ReactNative.Appearance.addChangeListener(({ colorScheme }) => {
      desiredScheme = normalizeScheme(colorScheme);
      void scheduleSwap();
    });
  } catch {
    subscription = null;
  }

  return async () => {
    disposed = true;
    subscription?.remove();
    subscription = null;
    if (swapping) await swapping;
    const activeAuto = removeAuto;
    removeAuto = null;
    current = null;
    if (activeAuto) await activeAuto();
    await removeLight();
    await removeDark();
  };
}
