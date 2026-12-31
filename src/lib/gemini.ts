// Each person uses their own key, kept in the phone's secure storage. It is never synced or built into the app.
import * as SecureStore from "expo-secure-store";
import { isCancelled, say, stopper } from "./progress";

const KEY = "gemini-key";
const API = "https://generativelanguage.googleapis.com/v1beta/models";
/** Flash-Lite only: newest first, the older one is the backup */
export const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
export const getKey = () => SecureStore.getItemAsync(KEY);
export const removeKey = () => SecureStore.deleteItemAsync(KEY);
export const wasSkipped = () => SecureStore.getItemAsync("gemini-skipped");
export const skip = () => SecureStore.setItemAsync("gemini-skipped", "yes");
/** set by the pop-up, so any screen can open it */
export const popup = { open: (_fromAccount?: boolean) => {} };

const explain = (status: number, message?: string) =>
  status === 429 ? "Your free limit is used up for now. Try again later."
  : status === 400 && /api key/i.test(message ?? "") || status === 401 || status === 403 ? "Google didn’t accept that key. Copy it again and check for missing characters."
  : message ?? `Gemini error ${status}`;

/** checks the key works before keeping it */
export async function saveKey(key: string) {
  const res = await fetch(`${API}?pageSize=1`, { headers: { "x-goog-api-key": key } });
  if (!res.ok) throw new Error(explain(res.status, (await res.json()).error?.message));
  await SecureStore.setItemAsync(KEY, key);
}

/** sends a file and gets JSON back; if one model is busy or slow, tries the next */
export async function ask(models: string[], data: string, mimeType: string, prompt: string, schema: object) {
  const key = await getKey();
  if (!key) throw new Error("Add your Gemini key in Account first.");
  let error = "";
  for (const model of models) {
    if (isCancelled()) throw new Error("Cancelled");
    const stop = stopper();
    say(`asking ${model}`);
    const timer = setTimeout(() => stop.abort(), 45000);
    try {
      const res = await fetch(`${API}/${model}:generateContent`, {
        method: "POST", signal: stop.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: mimeType, data } }, { text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: schema } }),
      });
      const json = await res.json();
      if (res.ok) say("got an answer, tidying it up");
      if (res.ok) return JSON.parse(json.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join(""));
      error = explain(res.status, json.error?.message);
      if (res.status !== 429 && res.status < 500) break;
      say("that one is busy");
    } catch (e) {
      if (isCancelled()) throw new Error("Cancelled");
      if (stop.signal.aborted) say("too slow, moving on");
      error = stop.signal.aborted ? "It took too long. Check your internet and try again." : (e as Error).message;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(error);
}
