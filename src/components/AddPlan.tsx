import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { busyTimes, ClassEntry, isDate, iso, Routine, Session, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import { Button, ui } from "./ui";

type Props = { study: boolean; tasks: Task[]; classes: ClassEntry[]; routines: Routine[]; fix?: { task: Task; session?: Session }; onSave: (t: Task[]) => void; onClose: () => void };

export default function AddPlan({ study, tasks, classes, routines, fix, onSave, onClose }: Props) {
  const [f, setF] = useState({ code: fix?.task.code ?? "", title: fix?.task.title ?? "", taskId: "", date: fix?.session?.date ?? (fix?.task.due || iso(new Date())), start: fix?.session?.start ?? "", end: fix?.session?.end ?? "", time: fix?.task.dueTime ?? "23:59" });
  // a block linked to a deadline keeps that deadline's name
  const linked = tasks.find((t) => t.id === f.taskId);
  const locked = !!(fix?.session && fix.task.due) || !!linked;
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const subjects = [...new Set(classes.map((e) => e.code || e.subject))];
  const open = tasks.filter((t) => t.due && !t.done);
  const next14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const input = (k: "code" | "title" | "date" | "start" | "end" | "time", hint: string) => (
    <TextInput style={ui.input} value={f[k]} placeholder={hint} maxLength={k === "title" ? 24 : undefined} placeholderTextColor={c.muted}
      onChangeText={(v) => set(k === "title" || k === "code" ? { [k]: v, taskId: "" } : { [k]: v })} />
  );
  const chip = (key: string, label: string, on: boolean, press: () => void) => (
    <Pressable key={key} onPress={press} style={[ui.chip, { flex: 0, paddingHorizontal: 12 }, on && { backgroundColor: c.marked }]}>
      <Text style={ui.body}>{label}</Text>
    </Pressable>
  );
  const wrap = [ui.row, { flexWrap: "wrap" as const }];

  // what's taken on the chosen day, and the gaps in between
  const weekday = (new Date(`${f.date}T12:00`).getDay() + 6) % 7;
  const taken = isDate(f.date) ? [
    ...busyTimes(classes, routines).filter((b) => b.day === weekday),
    ...tasks.filter((t) => !t.done).flatMap((t) => t.sessions.filter((x) => x.date === f.date && !x.done && x.id !== fix?.session?.id)
      .map((x) => ({ from: toMinutes(x.start), to: toMinutes(x.end), label: t.title }))),
  ].sort((a, b) => a.from - b.from) : [];
  const free: { from: number; to: number }[] = [];
  let cursor = 0;
  [...taken, { from: 1439, to: 1439 }].forEach((b) => {
    if (b.from - cursor >= 30) free.push({ from: cursor, to: b.from });
    cursor = Math.max(cursor, b.to);
  });
  const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const overlap = taken.find((b) => toMinutes(f.start) < b.to && toMinutes(f.end) > b.from);

  function save() {
    if (!f.title.trim() || !isDate(f.date)) return Alert.alert("Add a title and a date (YYYY-MM-DD).");
    const id = `${Date.now()}`, base = { id, title: f.title.trim(), code: f.code.trim(), done: false };
    const named = { title: f.title.trim(), code: f.code.trim() };
    if (!study) {
      if (isNaN(toMinutes(f.time))) return Alert.alert("Use a 24-hour time, like 23:59.");
      if (fix) onSave(tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, due: f.date, dueTime: f.time } : t)));
      else onSave([...tasks, { ...base, due: f.date, dueTime: f.time, sessions: [] }]);
    } else {
      if (!(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Use 24-hour times, with the end after the start.");
      const day = (new Date(`${f.date}T12:00`).getDay() + 6) % 7;
      const clash = busyTimes(classes, routines).find((b) => b.day === day && toMinutes(f.start) < b.to && toMinutes(f.end) > b.from);
      if (clash) return Alert.alert("That time is taken", `It overlaps ${clash.label}. Pick a free slot.`);
      if (fix?.session) {
        const moved = { ...fix.session, date: f.date, start: f.start, end: f.end };
        onSave(tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, sessions: t.sessions.map((x) => (x.id === moved.id ? moved : x)) } : t)));
        return onClose();
      }
      const session = { id, date: f.date, start: f.start, end: f.end };
      onSave(f.taskId ? tasks.map((t) => (t.id === f.taskId ? { ...t, sessions: [...t.sessions, session] } : t))
        : [...tasks, { ...base, due: "", sessions: [session] }]);
    }
    onClose();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{fix ? `Edit “${fix.task.title}”` : study ? "New study block" : "New deadline"}</Text>
      <Text style={ui.body}>{study ? "Time you set aside to work. It can’t overlap your routine." : "When something is due. Any time works, even during class."}</Text>
      {study && !fix && open.length > 0 && <>
        <Text style={ui.body}>Work on a deadline</Text>
        <View style={wrap}>{open.map((t) => chip(t.id, t.code ? `${t.code} · ${t.title}` : t.title, f.taskId === t.id,
          () => set(f.taskId === t.id ? { taskId: "", code: "", title: "" } : { taskId: t.id, code: t.code, title: t.title })))}</View>
        {linked && <Text style={ui.body}>🔒 {linked.code || "No subject"} · due {linked.due}. Tap it again to unlink.</Text>}
      </>}
      {!locked && <>
      <View style={wrap}>{subjects.map((s) => chip(s, s, f.code === s, () => set({ code: s, taskId: "" })))}</View>
      {input("code", "Subject (tap one above or type)")}
      {input("title", study ? "What will you work on?" : "What’s due?")}
      </>}
      <ScrollView horizontal contentContainerStyle={ui.row}>
        {next14.map((d) => chip(iso(d), d.toDateString().slice(0, 10), f.date === iso(d), () => set({ date: iso(d) })))}
      </ScrollView>
      {input("date", "Or type a date, YYYY-MM-DD")}
      {study ? (
        <>
          <View style={{ height: 18, borderRadius: 9, overflow: "hidden", backgroundColor: c.soft }}>
            {taken.map((b, i) => <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${b.from / 14.4}%`, width: `${(b.to - b.from) / 14.4}%`, backgroundColor: "#BDBBB4" }} />)}
          </View>
          <View style={[ui.row, { justifyContent: "space-between" }]}>
            {["12am", "6am", "12pm", "6pm", "12am"].map((t, i) => <Text key={i} style={[ui.body, { fontSize: 10 }]}>{t}</Text>)}
          </View>
          <Text style={ui.body}>Free times (tap one, then adjust)</Text>
          <View style={wrap}>{free.map((g) => chip(`${g.from}`, `${hm(g.from)}–${hm(g.to)}`, f.start === hm(g.from),
            () => set({ start: hm(g.from), end: hm(Math.min(g.from + 60, g.to)) })))}</View>
          {taken.map((b, i) => <Text key={i} style={[ui.body, { fontSize: 12 }]}>Taken {hm(b.from)}–{hm(Math.min(b.to, 1439))} · {b.label}</Text>)}
          {input("start", "Start, e.g. 18:00")}
          {input("end", "End, e.g. 19:30")}
          {overlap && <Text style={{ color: c.danger }}>Overlaps {overlap.label}</Text>}
        </>
      ) : input("time", "Due time, e.g. 23:59")}
      <Button label="Save" onPress={save} />
      <Button label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
