import type { PluginClientContext } from "@getpaseo/plugin/client";

type ThemeInput = Parameters<PluginClientContext["addTheme"]>[0];

/**
 * macOS light palette (matching Chat Polish's macOS preset):
 * white canvas, #f5f5f7 cards, #f2f2f7 grouped sidebar, Apple system blue accent.
 */
export const macosLight: ThemeInput = {
  id: "macos-light",
  name: "macOS 亮色",
  appearance: "light",
  colors: {
    background: "#ffffff",
    foreground: "#1d1d1f",
    raised: "#f5f5f7",
    control: "#ececf0",
    border: "#e5e5ea",
    accent: "#0071e3",
    mutedForeground: "#6e6e73",
    ring: "#a1a1a6",
    sidebar: "#f2f2f7",
  },
};

/**
 * Ghostty dark palette (matching Paseo's built-in ghosttyDarkColors):
 * slate-blue dark surfaces, deeper sidebar, blue accent.
 */
export const ghosttyDark: ThemeInput = {
  id: "ghostty-dark",
  name: "Ghostty 暗色",
  appearance: "dark",
  colors: {
    background: "#282c34",
    foreground: "#fafafa",
    raised: "#2f333d",
    control: "#383c48",
    border: "#353a47",
    accent: "#3570e0",
    mutedForeground: "#c8ccd8",
    ring: "#3570e0",
    sidebar: "#21252d",
    surface3: "#4a4f5e",
    surface4: "#5b6175",
    foregroundExtraMuted: "#a0a4b2",
  },
};
