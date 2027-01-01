import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AddPlan from "../../components/AddPlan";
import { Fab, Toggle, ui } from "../../components/ui";
import { clashFor, ClassEntry, clock, load, loadList, Routine, saveList, Session, Task } from "../../lib/schedule";
import { bold, c, useTheme } from "../../lib/theme";

export default function Tasks() {
  useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [mode, setMode] = useState(0);
  const [adding, setAdding] = useState(false);
  const [fix, setFix] = useState<{ task: Task; session: Session }>();
  const [closed, setClosed] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    loadList<Task>("tasks").then(setTasks);
    load().then(setClasses);
    loadList<Routine>("routines").then(setRoutines);
  }, []));
  const put = (next: Task[]) => { setTasks(next); saveList("tasks", next); };
  const study = mode === 1, finished = mode === 2;
  const clear = (subject?: string) => Alert.alert(`Clear finished${subject ? ` in ${subject}` : ""}?`, "This deletes them for good.", [
    { text: "Cancel" },
    { text: "Clear", style: "destructive", onPress: () => {
      const hit = (t: Task) => !subject || (t.code || "Other") === subject;
      put(tasks.filter((t) => !(t.done && hit(t)))
        .map((t) => (hit(t) ? { ...t, sessions: t.sessions.filter((x) => !x.done) } : t))
        .filter((t) => t.due || t.sessions.length));
    } },
  ]);

  const blockRows = tasks.flatMap((t) => t.sessions.map((x) => ({
        key: x.id, clash: t.done ? undefined : clashFor(x, classes, routines), fix: () => setFix({ task: t, session: x }), code: t.code, title: t.title, when: `${x.date} · ${clock(x.start)}–${clock(x.end)}`, sort: x.date + x.start.trim().padStart(5, "0"), done: !!x.done || t.done,
        toggle: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, done: false, sessions: u.sessions.map((y) => y.id === x.id ? { ...y, done: !(x.done || t.done) } : y) })),
        remove: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, sessions: u.sessions.filter((y) => y.id !== x.id) }).filter((u) => u.due || u.sessions.length)),
      })));
  const dueRows = tasks.filter((t) => t.due).map((t) => ({
        key: t.id, clash: undefined as string | undefined, fix: () => {}, code: t.code, title: t.title, when: `Due ${t.due} ${clock(t.dueTime ?? "23:59")}`, sort: t.due + (t.dueTime ?? "23:59").trim().padStart(5, "0"), done: t.done,
        toggle: () => put(tasks.map((u) => u.id === t.id ? { ...u, done: !u.done } : u)),
        remove: () => put(tasks.filter((u) => u.id !== t.id)),
      }));
  const rows = finished
    ? [...dueRows.map((r) => ({ ...r, when: `Deadline · ${r.when}` })), ...blockRows.map((r) => ({ ...r, when: `Study · ${r.when}` }))].filter((r) => r.done)
    : (study ? blockRows : dueRows).filter((r) => !r.done);
  rows.sort((a, b) => a.sort.localeCompare(b.sort));
  const subjects = [...new Set(rows.map((r) => r.code || "Other"))].sort();

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {adding || fix ? (
        <AddPlan fix={fix} study={study} tasks={tasks} classes={classes} routines={routines} onSave={put} onClose={() => { setAdding(false); setFix(undefined); }} />
      ) : (
        <>
          <View style={{ alignItems: "center", padding: 8 }}><Toggle options={["Deadlines", "Study", "Finished"]} value={mode} onChange={setMode} /></View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 8 }}>
            {rows.length === 0 && <Text style={ui.body}>{finished ? "Nothing finished yet." : study ? "No study blocks yet. Tap + to set aside time." : "No deadlines yet. Tap + to add one."}</Text>}
            {subjects.map((s) => (
              <View key={s} style={{ gap: 8 }}>
                <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
                <Text style={[ui.title, { fontSize: 17, flex: 1 }]} onPress={() => setClosed(closed.includes(s) ? closed.filter((x) => x !== s) : [...closed, s])}>
                  {closed.includes(s) ? "▸" : "▾"} {s}
                </Text>
                {finished && <Text style={ui.body} onPress={() => clear(s)}>Clear</Text>}
                </View>
                {!closed.includes(s) && rows.filter((r) => (r.code || "Other") === s).map((r) => (
                  <Pressable key={r.key} style={[ui.card, { flexDirection: "row", alignItems: "center" }, !!r.clash && { borderColor: c.danger, backgroundColor: c.pink }]} onPress={r.toggle}
                    onLongPress={() => Alert.alert("Delete this?", r.title, [{ text: "Cancel" }, { text: "Delete", style: "destructive", onPress: r.remove }])}>
                    <Text style={{ fontSize: 22, color: c.accent }}>{r.done ? "☑" : "☐"}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: bold, color: r.done ? c.muted : c.text, textDecorationLine: r.done ? "line-through" : "none" }}>{r.title}</Text>
                      <Text style={ui.body}>{r.when}</Text>
                      {!!r.clash && <Text style={{ fontFamily: bold, color: c.danger }} onPress={r.fix}>Clashes with {r.clash} · Fix conflict ›</Text>}
                    </View>
                  </Pressable>
                ))}
              </View>
            ))}
            {rows.length > 0 && <Text style={ui.body}>{finished ? "Tap to bring back." : "Tap to finish. Hold to delete."}</Text>}
            {finished && rows.length > 0 && <Text style={[ui.body, { textAlign: "center", padding: 12, color: c.danger }]} onPress={() => clear()}>Clear all</Text>}
          </ScrollView>
          {!finished && <Fab onPress={() => setAdding(true)} />}
        </>
      )}
    </SafeAreaView>
  );
}
