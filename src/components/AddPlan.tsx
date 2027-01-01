import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { busyTimes, ClassEntry, clock, freeMinutes, isDate, isOverloaded, iso, Routine, Session, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import TimeField from "./TimeField";
import { Box, Link, Primary, Toggle, ui } from "./ui";

type Props = { study: boolean; tasks: Task[]; classes: ClassEntry[]; routines: Routine[]; fix?: { task: Task; session?: Session }; onSave: (t: Task[]) => void; onClose: () => void };

export default function AddPlan({ study, tasks, classes, routines, fix, onSave, onClose }: Props) {
  const [f, setF] = useState({ code: fix?.task.code ?? "", title: fix?.task.title ?? "", taskId: "", date: fix?.session?.date ?? (fix?.task.due || iso(new Date())), start: fix?.session?.start ?? "", end: fix?.session?.end ?? "", time: fix?.task.dueTime ?? "23:59" });
  // a block linked to a deadline keeps that deadline's name
  const linked = tasks.find((t) => t.id === f.taskId);
  const locked = !!(fix?.session && fix.task.due) || !!linked;
  const [other, setOther] = useState(false);
  const [typing, setTyping] = useState(false);
  const [showTaken, setShowTaken] = useState(false);
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const subjects = [...new Set(classes.map((e) => e.code || e.subject))];
  const open = tasks.filter((t) => t.due && !t.done);
  const next14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const input = (k: "code" | "title" | "date", hint: string) => (
    <TextInput style={[ui.input, ui.field]} value={f[k]} placeholder={hint} maxLength={k === "title" ? 24 : undefined} placeholderTextColor={c.muted}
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

  const canPick = study && !fix && open.length > 0;
  const picking = canPick && !other;
  const custom = typing || !next14.some((d) => iso(d) === f.date);

  function save() {
    if (picking && !linked) return Alert.alert("Pick a deadline first.");
    if (!f.title.trim() || !isDate(f.date)) return Alert.alert("Add a title and a date (YYYY-MM-DD).");
    const id = `${Date.now()}`, base = { id, title: f.title.trim(), code: f.code.trim(), done: false };
    const named = { title: f.title.trim(), code: f.code.trim() };
    if (!study) {
      if (isNaN(toMinutes(f.time))) return Alert.alert("Pick a due time.");
      if (fix) onSave(tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, due: f.date, dueTime: f.time } : t)));
      else onSave([...tasks, { ...base, due: f.date, dueTime: f.time, sessions: [] }]);
    } else {
      if (!(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Pick a start and end time, with the end after the start.");
      if (overlap) return Alert.alert("That time is taken", `It overlaps ${overlap.label}. Pick a free slot.`);
      const session = { id, date: f.date, start: f.start, end: f.end };
      const moved = fix?.session && { ...fix.session, date: f.date, start: f.start, end: f.end };
      const next = moved ? tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, sessions: t.sessions.map((x) => (x.id === moved.id ? moved : x)) } : t))
        : f.taskId ? tasks.map((t) => (t.id === f.taskId ? { ...t, sessions: [...t.sessions, session] } : t))
        : [...tasks, { ...base, due: "", sessions: [session] }];
      const free = freeMinutes(f.date, classes, routines, next);
      // only warn if this save takes time away from an overloaded day
      if (isOverloaded(free) && free < freeMinutes(f.date, classes, routines, tasks)) {
        const hours = Math.floor(free / 60), mins = free % 60;
        const left = free ? [hours && `${hours} hr`, mins && `${mins} min`].filter(Boolean).join(" ") : "no time";
        return Alert.alert("That’s a packed day", `This leaves you ${left} free on ${new Date(`${f.date}T12:00`).toDateString().slice(0, 10)}.`,
          [{ text: "Pick another day", style: "cancel" }, { text: "Save anyway", onPress: () => { onSave(next); onClose(); } }]);
      }
      onSave(next);
    }
    onClose();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{fix ? `Edit “${fix.task.title}”` : study ? "New study block" : "New deadline"}</Text>
      {canPick && <Toggle options={["Deadline", "Something else"]} value={other ? 1 : 0}
        onChange={(i) => { setOther(i === 1); set({ taskId: "", code: "", title: "" }); }} />}
      <Box title="What">
        {picking ? open.map((t) => (
          <Pressable key={t.id} accessibilityRole="button" style={[ui.chip, { flex: 0, alignItems: "flex-start", padding: 8 }, f.taskId === t.id && { backgroundColor: c.marked }]}
            onPress={() => set({ taskId: t.id, code: t.code, title: t.title })}>
            <Text style={ui.head}>{t.code ? `${t.code} · ${t.title}` : t.title}</Text>
            <Text style={ui.body}>Due {t.due}</Text>
          </Pressable>
        )) : locked ? <Text style={ui.body}>{f.code ? `${f.code} · ` : ""}{f.title} (linked to its deadline)</Text> : <>
          <View style={wrap}>{subjects.map((s) => chip(s, s, f.code === s, () => set({ code: s, taskId: "" })))}</View>
          {input("code", "Subject")}
          {input("title", study ? "What will you work on?" : "What’s due?")}
        </>}
      </Box>
      <Box title="Day">
        <ScrollView horizontal contentContainerStyle={ui.row}>
          {next14.map((d) => chip(iso(d), d.toDateString().slice(0, 10), !custom && f.date === iso(d), () => { setTyping(false); set({ date: iso(d) }); }))}
          {chip("other", "Other", custom, () => setTyping(true))}
        </ScrollView>
        {custom && input("date", "YYYY-MM-DD")}
      </Box>
      <Box title="Time">
        {study ? <>
          <View style={{ height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: c.card }}>
            {taken.map((b, i) => <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${b.from / 14.4}%`, width: `${(b.to - b.from) / 14.4}%`, backgroundColor: c.marked }} />)}
          </View>
          <View style={[ui.row, { justifyContent: "space-between" }]}>
            {["12am", "6am", "12pm", "6pm", "12am"].map((t, i) => <Text key={i} style={[ui.body, { fontSize: 10 }]}>{t}</Text>)}
          </View>
          <View style={wrap}>{free.map((g) => chip(`${g.from}`, `${clock(hm(g.from))}–${clock(hm(g.to))}`, f.start === hm(g.from),
            () => set({ start: hm(g.from), end: hm(Math.min(g.from + 60, g.to)) })))}</View>
          <View style={[ui.row, { gap: 8 }]}><TimeField label="Start" value={f.start} onChange={(start) => set({ start })} />
            <TimeField label="End" value={f.end} startAt={f.start} onChange={(end) => set({ end })} /></View>
          {overlap && <Text style={{ color: c.danger }}>Overlaps {overlap.label}</Text>}
          {taken.length > 0 && <Link label={showTaken ? "Hide what’s taken" : "See what’s taken"} onPress={() => setShowTaken(!showTaken)} />}
          {showTaken && taken.map((b, i) => <Text key={i} style={[ui.body, { fontSize: 12 }]}>{clock(hm(b.from))}–{clock(hm(Math.min(b.to, 1439)))} · {b.label}</Text>)}
        </> : <View style={ui.row}><TimeField label="Due" value={f.time} onChange={(time) => set({ time })} /></View>}
      </Box>
      <Primary label="Save" onPress={save} />
      <Link label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
