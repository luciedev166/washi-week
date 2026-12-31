import { File } from "expo-file-system";
import { ClassEntry } from "./schedule";

export async function extractTimetable(uri: string, mimeType: string): Promise<ClassEntry[]> {
  const data = await new File(uri).base64();
  const res = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, mimeType }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? `Server error ${res.status}`);
  return json.map((e: Omit<ClassEntry, "id">, i: number) => ({ ...e, id: `${Date.now()}-${i}` }));
}
