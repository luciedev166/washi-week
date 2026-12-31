import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AddPlan from "../components/AddPlan";
import { Fab, Toggle, ui } from "../components/ui";
import { ClassEntry, load, loadList, Routine, saveList, Task } from "../lib/schedule";
import { bold, c } from "../lib/theme";

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [mode, setMode] = useState(0);
  const [adding, setAdding] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    loadList<Task>("tasks").then(setTasks);
    load().then(setClasses);
    loadList<Routine>("routines").then(setRoutines);
  }, []));
  const put = (next: Task[]) => { setTasks(next); saveList("tasks", next); };
  const study = mode === 1;

  const rows = study
    ? tasks.flatMap((t) => t.sessions.map((x) => ({
        key: x.id, code: t.code, title: t.title, when: `${x.date} · ${x.start}–${x.end}`, sort: x.date + x.start, done: !!x.done || t.done,
        toggle: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, done: x.done || u.done ? false : u.done, sessions: u.sessions.map((y) => y.id === x.id ? { ...y, done: !(x.done || t.done) } : y) })),
        remove: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, sessions: u.sessions.filter((y) => y.id !== x.id) }).filter((u) => u.due || u.sessions.length)),
      })))
    : tasks.filter((t) => t.due).map((t) => ({
        key: t.id, code: t.code, title: t.title, when: `Due ${t.due} ${t.dueTime ?? "23:59"}`, sort: t.due + (t.dueTime ?? ""), done: t.done,
        toggle: () => put(tasks.map((u) => u.id === t.id ? { ...u, done: !u.done } : u)),
        remove: () => put(tasks.filter((u) => u.id !== t.id)),
      }));
  rows.sort((a, b) => Number(a.done) - Number(b.done) || a.sort.localeCompare(b.sort));
  const subjects = [...new Set(rows.map((r) => r.code || "Other"))].sort();

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {adding ? (
        <AddPlan study={study} tasks={tasks} classes={classes} routines={routines} onSave={put} onClose={() => setAdding(false)} />
      ) : (
        <>
          <View style={{ alignItems: "center", padding: 8 }}><Toggle options={["Deadlines", "Study blocks"]} value={mode} onChange={setMode} /></View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 8 }}>
            {rows.length === 0 && <Text style={ui.body}>{study ? "No study blocks yet. Tap + to set aside time." : "No deadlines yet. Tap + to add one."}</Text>}
            {subjects.map((s) => (
              <View key={s} style={{ gap: 8 }}>
                <Text style={[ui.title, { fontSize: 17 }]} onPress={() => setClosed(closed.includes(s) ? closed.filter((x) => x !== s) : [...closed, s])}>
                  {closed.includes(s) ? "▸" : "▾"} {s}
                </Text>
                {!closed.includes(s) && rows.filter((r) => (r.code || "Other") === s).map((r) => (
                  <Pressable key={r.key} style={[ui.card, { flexDirection: "row", alignItems: "center" }]} onPress={r.toggle}
                    onLongPress={() => Alert.alert("Delete this?", r.title, [{ text: "Cancel" }, { text: "Delete", style: "destructive", onPress: r.remove }])}>
                    <Text style={{ fontSize: 22, color: c.accent }}>{r.done ? "☑" : "☐"}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: bold, color: r.done ? c.muted : c.text, textDecorationLine: r.done ? "line-through" : "none" }}>{r.title}</Text>
                      <Text style={ui.body}>{r.when}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ))}
            {rows.length > 0 && <Text style={ui.body}>Tap to finish. Hold to delete.</Text>}
          </ScrollView>
          <Fab onPress={() => setAdding(true)} />
        </>
      )}
    </SafeAreaView>
  );
}
