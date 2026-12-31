import { File } from "expo-file-system";
import { ask } from "./gemini";
import { withProgress } from "./progress";
import { ClassEntry } from "./schedule";

const S = { type: "STRING" };
const schema = { type: "ARRAY", items: { type: "OBJECT",
  properties: { subject: S, code: S, day: { type: "INTEGER" }, start: S, end: S, room: S, note: S },
  required: ["subject", "code", "day", "start", "end", "room", "note"] } };
const PROMPT = `Extract every class meeting from this university timetable. One item per day per class.
day: 0=Monday ... 6=Sunday, -1 if unclear. start/end: 24-hour HH:MM, "" if unclear.
subject: full name only if shown, otherwise the abbreviation. code: the abbreviation. room: the building and room as written, "Online" for online classes, "" if missing.
note: anything uncertain or unusual (alternating weeks, specific dates, lab), else "". Never guess.`;

export async function extractTimetable(uri: string, mimeType: string): Promise<ClassEntry[]> {
  return withProgress("your timetable", async () => {
    const found = await ask(["gemini-3.8-flash", "gemini-3.1-flash-lite"], await new File(uri).base64(), mimeType, PROMPT, schema);
    return found.map((e: Omit<ClassEntry, "id">, i: number) => ({ ...e, id: `${Date.now()}-${i}` }));
  });
}
