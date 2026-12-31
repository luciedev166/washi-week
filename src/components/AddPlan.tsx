import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { busyTimes, ClassEntry, isDate, iso, Routine, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import { Button, ui } from "./ui";

type Props = { study: boolean; tasks: Task[]; classes: ClassEntry[]; routines: Routine[]; onSave: (t: Task[]) => void; onClose: () => void };

export default function AddPlan({ study, tasks, classes, routines, onSave, onClose }: Props) {
  const [f, setF] = useState({ code: "", title: "", taskId: "", date: iso(new Date()), start: "", end: "", time: "23:59" });
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const subjects = [...new Set(classes.map((e) => e.code || e.subject))];
  const open = tasks.filter((t) => t.due && !t.done && t.code === f.code);
  const next14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const input = (k: "code" | "title" | "date" | "start" | "end" | "time", hint: string) => (
    <TextInput style={ui.input} value={f[k]} placeholder={hint} placeholderTextColor={c.muted}
      onChangeText={(v) => set(k === "title" || k === "code" ? { [k]: v, taskId: "" } : { [k]: v })} />
  );
  const chip = (key: string, label: string, on: boolean, press: () => void) => (
    <Pressable key={key} onPress={press} style={[ui.chip, { flex: 0, paddingHorizontal: 12 }, on && { backgroundColor: c.marked }]}>
      <Text style={ui.body}>{label}</Text>
    </Pressable>
  );
  const wrap = [ui.row, { flexWrap: "wrap" as const }];

  function save() {
    if (!f.title.trim() || !isDate(f.date)) return Alert.alert("Add a title and a date (YYYY-MM-DD).");
    const id = `${Date.now()}`, base = { id, title: f.title.trim(), code: f.code.trim(), done: false };
    if (!study) {
      if (isNaN(toMinutes(f.time))) return Alert.alert("Use a 24-hour time, like 23:59.");
      onSave([...tasks, { ...base, due: f.date, dueTime: f.time, sessions: [] }]);
    } else {
      if (!(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Use 24-hour times, with the end after the start.");
      const day = (new Date(`${f.date}T12:00`).getDay() + 6) % 7;
      const clash = busyTimes(classes, routines).find((b) => b.day === day && toMinutes(f.start) < b.to && toMinutes(f.end) > b.from);
      if (clash) return Alert.alert("That time is taken", `It overlaps ${clash.label}. Pick a free slot.`);
      const session = { id, date: f.date, start: f.start, end: f.end };
      onSave(f.taskId ? tasks.map((t) => (t.id === f.taskId ? { ...t, sessions: [...t.sessions, session] } : t))
        : [...tasks, { ...base, due: "", sessions: [session] }]);
    }
    onClose();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{study ? "New study block" : "New deadline"}</Text>
      <Text style={ui.body}>{study ? "Time you set aside to work. It can’t overlap your routine." : "When something is due. Any time works, even during class."}</Text>
      <View style={wrap}>{subjects.map((s) => chip(s, s, f.code === s, () => set({ code: s, taskId: "" })))}</View>
      {input("code", "Subject (tap one above or type)")}
      {study && open.length > 0 && <Text style={ui.body}>Working on a deadline?</Text>}
      {study && <View style={wrap}>{open.map((t) => chip(t.id, t.title, f.taskId === t.id, () => set({ taskId: t.id, title: t.title })))}</View>}
      {input("title", study ? "What will you work on?" : "What’s due?")}
      <ScrollView horizontal contentContainerStyle={ui.row}>
        {next14.map((d) => chip(iso(d), d.toDateString().slice(0, 10), f.date === iso(d), () => set({ date: iso(d) })))}
      </ScrollView>
      {input("date", "Or type a date, YYYY-MM-DD")}
      {study ? <>{input("start", "Start, e.g. 18:00")}{input("end", "End, e.g. 19:30")}</> : input("time", "Due time, e.g. 23:59")}
      <Button label="Save" onPress={save} />
      <Button label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
