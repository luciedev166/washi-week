// Runs on your laptop (the Expo dev server), never on the phone, so the key stays private.
const MODEL = "gemini-3.8-flash"; // try "gemini-3.1-flash-lite" if you hit free limits
const S = { type: "STRING" };
const schema = { type: "ARRAY", items: { type: "OBJECT",
  properties: { subject: S, code: S, day: { type: "INTEGER" }, start: S, end: S, room: S, note: S },
  required: ["subject", "code", "day", "start", "end", "room", "note"] } };
const PROMPT = `Extract every class meeting from this university timetable. One item per day per class.
day: 0=Monday ... 6=Sunday, -1 if unclear. start/end: 24-hour HH:MM, "" if unclear.
subject: full name only if shown, otherwise the abbreviation. code: the abbreviation. room: the building and room as written, "Online" for online classes, "" if missing.
note: anything uncertain or unusual (alternating weeks, specific dates, lab), else "". Never guess.`;

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "Add GEMINI_API_KEY to .env, then restart Expo." }, { status: 500 });
  try {
    const { data, mimeType } = await req.json();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts: [{ inline_data: { mime_type: mimeType, data } }, { text: PROMPT }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schema },
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message ?? `Gemini error ${res.status}`);
  const text = json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
  if (!text) throw new Error("No timetable came back. Try a clearer file.");
    return Response.json(JSON.parse(text));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
