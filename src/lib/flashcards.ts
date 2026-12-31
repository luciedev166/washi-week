import { Directory, File, Paths } from "expo-file-system";
import Storage from "expo-sqlite/kv-store";

export const TERMS = ["Prelims", "Midterms", "Semi-Finals", "Finals"];
export type Card = { id: string; code: string; term: string; name: string };

/** each card gets its own folder, so two files with the same name never collide */
const folder = (id: string) => new Directory(Paths.document, "flashcards", id);
export const loadCards = async (): Promise<Card[]> => JSON.parse((await Storage.getItem("flashcards")) ?? "[]");
const saveCards = (cards: Card[]) => Storage.setItem("flashcards", JSON.stringify(cards));
const readable = (s: string) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

/** Picks an HTML file and keeps a copy inside the app, so it still opens if the original is deleted */
export async function addCard(code: string, term: string) {
  const pick = await File.pickFileAsync({ mimeTypes: ["text/html"] });
  if (pick.canceled) return;
  const id = `${Date.now()}`, dir = folder(id);
  dir.create({ intermediates: true });
  try {
    await pick.result.copy(dir);
    const name = readable(dir.list()[0].name).replace(/\.html?$/i, "");
    await saveCards([...(await loadCards()), { id, code, term, name }]);
  } catch (e) {
    dir.delete();
    throw e;
  }
}

export async function readCard(id: string) {
  const file = folder(id).list().find((x) => x instanceof File);
  if (!file) throw new Error("The file is missing. Remove it and add it again.");
  return (file as File).text();
}

export async function removeCard(id: string) {
  const dir = folder(id);
  if (dir.exists) dir.delete();
  await saveCards((await loadCards()).filter((x) => x.id !== id));
}
