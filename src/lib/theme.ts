// Colors borrowed from little-hours
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

const light = {
  paper: "#F9F8F3", line: "#DCE7F3", card: "#FDFCF9", soft: "#E9F0F8", accent: "#5F7FA8", marked: "#B7CCE6",
  butter: "#FFF3D1", pink: "#FBE9EC", text: "#44516B", muted: "#66738C", onAccent: "#FFFFFF", danger: "#C0453F",
  class: "#DCE8D8", classEdge: "#8FA888", routine: "#EFE9DC", routineEdge: "#BFB39B",
  study: "#FFE08A", studyEdge: "#D9B23F", event: "#E2D5F5", quiet: "#EEEDE9", quietEdge: "#DAD8D2",
};
const night: typeof light = {
  paper: "#1C2338", line: "#2A3452", card: "#242D47", soft: "#2E3956", accent: "#9DB8DE", marked: "#46597F",
  butter: "#4A4330", pink: "#45303E", text: "#F3EEDF", muted: "#AEB8CF", onAccent: "#1C2338", danger: "#F08A84",
  class: "#33493F", classEdge: "#7FA08C", routine: "#3D3B45", routineEdge: "#77717F",
  study: "#6B5A24", studyEdge: "#D9B23F", event: "#4E3D70", quiet: "#283049", quietEdge: "#3A4564",
};

export const THEMES = { light: "Light", dark: "Dark", washi: "Washi light", washiDark: "Washi dark" };
export type Theme = keyof typeof THEMES;

const saved = Storage.getItemSync("theme") as Theme | null;
export let theme: Theme = saved && saved in THEMES ? saved : "light";
export const isDark = () => theme === "dark" || theme === "washiDark";
export const isWashi = () => theme.startsWith("washi");
export const c = { ...(isDark() ? night : light) };

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f); };
/** every screen calls this so it redraws when the theme changes, without losing your place */
export const useTheme = () => useSyncExternalStore(subscribe, () => theme);
export function setTheme(next: Theme) {
  theme = next;
  Object.assign(c, isDark() ? night : light);
  Storage.setItemSync("theme", next);
  listeners.forEach((f) => f());
}

/** builds a stylesheet once per theme, when first used */
export function themed<T extends object>(make: () => T): T {
  const cache: Partial<Record<Theme, T>> = {};
  return new Proxy({} as T, { get: (_, key) => (cache[theme] ??= make())[key as keyof T] });
}

export const font = "ZenMaruGothic_500Medium";
export const bold = "ZenMaruGothic_700Bold";
