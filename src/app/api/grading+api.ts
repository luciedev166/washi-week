const N = { type: "NUMBER" }, S = { type: "STRING" };
const schema = { type: "OBJECT", required: ["passing", "items"], properties: { passing: N,
  items: { type: "ARRAY", items: { type: "OBJECT", required: ["id", "parentId", "name", "weight", "note"],
    properties: { id: N, parentId: N, name: S, weight: N, note: S } } } } };
const PROMPT = `Extract this class grading system as a tree. parentId is 0 for top-level items.
weight: the percentage as written, -1 if not stated. Terms or lecture/lab splits are parents.
Use these names when they mean the same thing: Quizzes, Seatwork, Assignments, Laboratory, Exams, Project, Recitation, Attendance.
passing: the raw percentage needed to pass, -1 if not stated. note: anything unclear or any special rule, else "". Never guess.`;

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "Add GEMINI_API_KEY to .env, then restart Expo." }, { status: 500 });
  try {
    const { data, mimeType } = await req.json();
    let error = "";
    for (const model of ["gemini-3.1-flash-lite", "gemini-3.8-flash"]) {
      try {
        console.log(`[grading] file received (${Math.round(data.length / 1024)} KB), asking ${model}...`);
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          signal: AbortSignal.timeout(40000),
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: mimeType, data } }, { text: PROMPT }] }],
            generationConfig: { responseMimeType: "application/json", responseSchema: schema } }),
        });
        const json = await res.json();
        console.log(`[grading] ${model} replied ${res.status}`);
        if (res.ok) return Response.json(JSON.parse(json.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join("")));
        error = json.error?.message ?? `Gemini error ${res.status}`;
        if (res.status !== 429 && res.status !== 503) break; // only busy errors try the other model
      } catch (e) {
        error = `${model}: ${(e as Error).message}`;
        console.log("[grading]", error); // slow or broken reply: try the next model
      }
    }
    return Response.json({ error }, { status: 502 });
  } catch (e) {
    console.log("[grading] failed:", (e as Error).message);
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}