import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ui } from "../components/ui";
import { busyTimes, isDate, iso, load, loadList, Routine, saveList, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [f, setF] = useState({ title: "", code: "", due: iso(new Date()), dueTime: "23:59" });
  const [s, setS] = useState({ task: "", date: iso(new Date()), start: "", end: "" });
  useFocusEffect(useCallback(() => { loadList<Task>("tasks").then(setTasks); }, []));

  const put = (next: Task[]) => { setTasks(next); saveList("tasks", next); };
  const edit = (id: string, patch: Partial<Task>) => put(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const input = (value: string, hint: string, on: (v: string) => void) => (
    <TextInput style={ui.input} value={value} placeholder={hint} placeholderTextColor={c.muted} onChangeText={on} />
  );

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={ui.card}>
          {input(f.title, "Task, e.g. DSA Laboratory 4", (title) => setF({ ...f, title }))}
          {input(f.code, "Subject, e.g. DSA", (code) => setF({ ...f, code }))}
          {input(f.due, "Due date YYYY-MM-DD", (due) => setF({ ...f, due }))}
          {input(f.dueTime, "Due time, e.g. 23:59", (dueTime) => setF({ ...f, dueTime }))}
          <Button label="Add task" onPress={() => {
            if (!f.title.trim() || !isDate(f.due) || isNaN(toMinutes(f.dueTime))) return Alert.alert("Add a title, a date (YYYY-MM-DD) and a 24-hour time.");
            put([...tasks, { ...f, id: `${Date.now()}`, done: false, sessions: [] }]);
            setF({ ...f, title: "" });
          }} />
        </View>
        {[...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)).map((t) => (
          <View key={t.id} style={ui.card}>
            <Text style={[ui.title, { fontSize: 16 }]} onPress={() => edit(t.id, { done: !t.done })}>{t.done ? "☑" : "☐"} {t.title}</Text>
            <Text style={ui.body}>{t.code} · due {t.due} {t.dueTime ?? "23:59"}</Text>
            {t.sessions.map((x) => (
              <Text key={x.id} style={ui.body} onPress={() => edit(t.id, { sessions: t.sessions.filter((y) => y.id !== x.id) })}>
                {x.date} · {x.start}–{x.end}  ✕
              </Text>
            ))}
            {s.task === t.id ? (
              <>
                {input(s.date, "Date YYYY-MM-DD", (date) => setS({ ...s, date }))}
                {input(s.start, "Start, e.g. 18:00", (start) => setS({ ...s, start }))}
                {input(s.end, "End, e.g. 19:30", (end) => setS({ ...s, end }))}
                <Button label="Save study session" onPress={async () => {
                  if (!isDate(s.date) || !(toMinutes(s.end) > toMinutes(s.start))) return Alert.alert("Check the date and 24-hour times.");
                  const day = (new Date(`${s.date}T12:00`).getDay() + 6) % 7;
                  const clash = busyTimes(await load(), await loadList<Routine>("routines"))
                    .find((b) => b.day === day && toMinutes(s.start) < b.to && toMinutes(s.end) > b.from);
                  if (clash) return Alert.alert("That time is taken", `It overlaps ${clash.label}. Pick a free slot.`);
                  edit(t.id, { sessions: [...t.sessions, { id: `${Date.now()}`, date: s.date, start: s.start, end: s.end }] });
                  setS({ ...s, task: "" });
                }} />
              </>
            ) : <Button label="Plan a study session" onPress={() => setS({ ...s, task: t.id })} />}
            <Text style={ui.body} onPress={() => Alert.alert("Delete this task?", t.title, [{ text: "Cancel" }, { text: "Delete", style: "destructive", onPress: () => put(tasks.filter((x) => x.id !== t.id)) }])}>Delete task</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
