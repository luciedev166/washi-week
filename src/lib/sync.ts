import { Directory, File, Paths } from "expo-file-system";
import Storage from "expo-sqlite/kv-store";
import * as drive from "./drive";
import { Card } from "./flashcards";
import { Book, Grading } from "./grades";
import { merge } from "./merge";
import { Note } from "./notes";
import { ClassEntry, EventItem, loadList, Routine, saveList, Task } from "./schedule";

const STATE = "washi-week.json";
type Data = {
  classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[]; notes: Note[]; flashcards: Card[];
  grades: { id: string; g: Grading }[];
};
const EMPTY: Data = { classes: [], routines: [], tasks: [], events: [], notes: [], flashcards: [], grades: [] };

async function readLocal(): Promise<Data> {
  const book: Book = JSON.parse((await Storage.getItem("grades")) ?? "{}");
  return {
    classes: await loadList("classes"), routines: await loadList("routines"), tasks: await loadList("tasks"), events: await loadList("events"),
    notes: await loadList("notes"), flashcards: await loadList("flashcards"),
    grades: Object.entries(book).map(([id, g]) => ({ id, g })),
  };
}

async function writeLocal({ grades, ...lists }: Data) {
  for (const [key, list] of Object.entries(lists)) await saveList<{ id: string }>(key, list);
  await Storage.setItem("grades", JSON.stringify(Object.fromEntries(grades.map((x) => [x.id, x.g]))));
}

function mergeData(base: Data, local: Data, remote: Data): Data {
  const notes = merge(base.notes, local.notes, remote.notes);
  const folders = new Set(notes.filter((n) => n.kind === "folder").map((n) => n.id));
  return {
    classes: merge(base.classes, local.classes, remote.classes),
    routines: merge(base.routines, local.routines, remote.routines),
    tasks: merge(base.tasks, local.tasks, remote.tasks),
    // files saved before events existed have no list: that is "no change", not "all deleted"
    events: merge(base.events ?? [], local.events, remote.events ?? base.events ?? []),
    // if a folder was deleted elsewhere but has new things in it, move them up so they aren't hidden
    notes: notes.map((n) => (n.parent && !folders.has(n.parent) ? { ...n, parent: "" } : n)),
    flashcards: merge(base.flashcards, local.flashcards, remote.flashcards),
    grades: merge(base.grades, local.grades, remote.grades),
  };
}

/** every note and flashcard that has a file, as "kind~id" (kind is also its folder on the phone) */
const fileKeys = (d: Data) => [
  ...d.notes.filter((n) => n.kind !== "folder").map((n) => `notes~${n.id}`),
  ...d.flashcards.map((f) => `flashcards~${f.id}`),
];
const dirOf = (key: string) => new Directory(Paths.document, ...key.split("~"));

export const lastSynced = (user: string) => Storage.getItem(`synced-at:${user}`);

export async function sync(user: string) {
  const files = await drive.list();
  const state = files.find((f) => f.name === STATE);
  // no file on Drive (first time, or the app's data was wiped there) means nothing counts as deleted
  const base: Data = state ? JSON.parse((await Storage.getItem(`sync-base:${user}`)) ?? "null") ?? EMPTY : EMPTY;
  const remote: Data = state ? JSON.parse(await (await drive.download(state.id)).text()) : EMPTY;
  const local = await readLocal();
  const merged = mergeData(base, local, remote);
  const blobsOf = (key: string) => files.filter((f) => f.name.startsWith(`${key}~`));

  // files first, so the lists never point at something that hasn't arrived
  for (const key of fileKeys(merged)) {
    const dir = dirOf(key);
    const file = dir.exists ? dir.list().find((x): x is File => x instanceof File) : undefined;
    const [blob] = blobsOf(key);
    if (file && !blob) await drive.create(`${key}~${file.name}`, await file.bytes());
    if (!file && blob) {
      const bytes = await (await drive.download(blob.id)).bytes();
      dir.create({ intermediates: true, idempotent: true });
      await new File(dir, blob.name.slice(key.length + 1)).write(bytes);
    }
  }

  const json = JSON.stringify(merged);
  if (state) await drive.update(state.id, json);
  else await drive.create(STATE, json);

  // merge once more in case something was edited while we were syncing
  await writeLocal(mergeData(local, await readLocal(), merged));
  await Storage.setItem(`sync-base:${user}`, json);
  await Storage.setItem(`synced-at:${user}`, new Date().toISOString());

  const kept = new Set(fileKeys(merged));
  for (const key of new Set([base, local, remote].flatMap(fileKeys))) {
    if (kept.has(key)) continue;
    const dir = dirOf(key);
    if (dir.exists) dir.delete();
    for (const blob of blobsOf(key)) await drive.remove(blob.id);
  }
}
