import Storage from "expo-sqlite/kv-store";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export type ClassEntry = { id: string; subject: string; code: string; day: number; start: string; end: string; room: string; note: string };

/** "13:30" -> 810, or NaN if it isn't a valid time */
export const toMinutes = (t: string) => {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t.trim());
  return m ? +m[1] * 60 + +m[2] : NaN;
};
export const isValid = (e: ClassEntry) => e.day >= 0 && e.day <= 6 && toMinutes(e.end) > toMinutes(e.start);
/** Monday first, earliest first; unclear days or times go to the top so they get checked */
export const sortClasses = (list: ClassEntry[]) =>
  [...list].sort((a, b) => a.day - b.day || (toMinutes(a.start) || 0) - (toMinutes(b.start) || 0));
export const load = async (): Promise<ClassEntry[]> => JSON.parse((await Storage.getItem("classes")) ?? "[]");
export const save = (e: ClassEntry[]) => Storage.setItem("classes", JSON.stringify(e));
