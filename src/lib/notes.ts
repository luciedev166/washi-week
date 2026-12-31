import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import Storage from "expo-sqlite/kv-store";

export type Kind = "img" | "folder" | "doc";
/** parent is the id of the folder it sits in, "" if it's directly under the term */
export type Note = { id: string; code: string; term: string; kind: Kind; name: string; parent: string };
type Where = Omit<Note, "id" | "name">;

const DOCS = [
  "application/pdf", "text/plain",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

const dirOf = (id: string) => new Directory(Paths.document, "notes", id);
export const fileOf = (id: string) => dirOf(id).list().find((x): x is File => x instanceof File);
export const loadNotes = async (): Promise<Note[]> => JSON.parse((await Storage.getItem("notes")) ?? "[]");
const saveNotes = (notes: Note[]) => Storage.setItem("notes", JSON.stringify(notes));
const readable = (s: string) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

/** copies picked files into the app, so they stay even if the originals are deleted */
async function keep(files: File[], where: Where) {
  const added: Note[] = [];
  try {
    for (const [i, source] of files.entries()) {
      const id = `${Date.now()}-${i}`, dir = dirOf(id);
      dir.create({ intermediates: true });
      try {
        await source.copy(dir);
        added.push({ ...where, id, name: readable(fileOf(id)!.name) });
      } catch (e) {
        dir.delete();
        throw e;
      }
    }
  } finally {
    // if one file fails, the ones before it are still saved
    if (added.length) await saveNotes([...(await loadNotes()), ...added]);
  }
}

export async function addImages(code: string, term: string, parent: string) {
  const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, quality: 1 });
  if (!pick.canceled) await keep(pick.assets.map((a) => new File(a.uri)), { code, term, parent, kind: "img" });
}

export async function addDocs(code: string, term: string) {
  const pick = await File.pickFileAsync({ mimeTypes: DOCS, multipleFiles: true });
  if (!pick.canceled) await keep(pick.result, { code, term, parent: "", kind: "doc" });
}

export async function addFolder(code: string, term: string, parent: string, name: string) {
  await saveNotes([...(await loadNotes()), { id: `${Date.now()}`, code, term, parent, name, kind: "folder" }]);
}

/** removes a note, plus everything inside it if it's a folder */
export async function removeNote(id: string) {
  const all = await loadNotes();
  const inside = (top: string): string[] => [top, ...all.filter((x) => x.parent === top).flatMap((x) => inside(x.id))];
  const gone = inside(id);
  gone.map(dirOf).forEach((d) => { if (d.exists) d.delete(); });
  await saveNotes(all.filter((x) => !gone.includes(x.id)));
}
