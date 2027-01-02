import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { afterDue, blocker, ClassEntry, clock, dayName, freeMinutes, hhmm as hm, isOverloaded, iso, nowMinutes, EventItem, Routine, Session, span, Task, takenOn, toMinutes } from "../lib/schedule";
import { bold, c } from "../lib/theme";
import Calendar from "./Calendar";
import DayPreview from "./DayPreview";
import TimeField from "./TimeField";
import WeekPick from "./WeekPick";
import { Box, Link, Primary, Toggle, ui } from "./ui";

type Props = { study: boolean; tasks: Task[]; classes: ClassEntry[]; routines: Routine[]; events: EventItem[]; fix?: { task: Task; session?: Session }; onSave: (t: Task[]) => void; onClose: () => void; move?: { date: string; late: boolean }; onKeep?: () => void };

export default function AddPlan({ study, tasks, classes, routines, events, fix, onSave, onClose, move, onKeep }: Props) {
  const [f, setF] = useState(() => {
    const date = move?.date ?? fix?.session?.date ?? (fix?.task.due || iso(new Date()));
    let start = fix?.session?.start ?? "", end = fix?.session?.end ?? "";
    // when moving, keep the same hours only if they work on the new day
    if (move && blocker(date, start, end, takenOn(date, classes, routines, tasks, events, fix?.session?.id), move.late ? undefined : fix?.task)) start = end = "";
    return { code: fix?.task.code ?? "", title: fix?.task.title ?? "", taskId: "", date, start, end, time: fix?.task.dueTime ?? "23:59" };
  });
  // a block linked to a deadline keeps that deadline's name
  const linked = tasks.find((t) => t.id === f.taskId);
  const locked = !!(fix?.session && fix.task.due) || !!linked;
  const [other, setOther] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const [showTaken, setShowTaken] = useState(false);
  // the tasks as they'd be after saving, while asking "Are you sure?"
  const [preview, setPreview] = useState<Task[]>();
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  const subjects = [...new Set(classes.map((e) => e.code || e.subject))];
  const open = tasks.filter((t) => t.due && !t.done);
  const input = (k: "code" | "title", hint: string) => (
    <TextInput style={[ui.input, ui.field]} value={f[k]} placeholder={hint} maxLength={k === "title" ? 24 : undefined} placeholderTextColor={c.muted}
      onChangeText={(v) => set({ [k]: v, taskId: "" })} />
  );
  const chip = (key: string, label: string, on: boolean, press: () => void) => (
    <Pressable key={key} onPress={press} style={[ui.chip, { flex: 0, paddingHorizontal: 12 }, on && { backgroundColor: c.marked }]}>
      <Text style={[ui.body, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
  const action = { fontFamily: bold, color: c.accent, textAlign: "center" as const, padding: 8 };
  const wrap = [ui.row, { flexWrap: "wrap" as const }];

  // what's taken on the chosen day, and the gaps in between
  const taken = takenOn(f.date, classes, routines, tasks, events, fix?.session?.id);
  const free: { from: number; to: number }[] = [];
  let cursor = 0;
  [...taken, { from: 1439, to: 1439 }].forEach((b) => {
    if (b.from - cursor >= 30) free.push({ from: cursor, to: b.from });
    cursor = Math.max(cursor, b.to);
  });
  const overlap = taken.find((b) => toMinutes(f.start) < b.to && toMinutes(f.end) > b.from);

  const canPick = study && !fix && open.length > 0;
  const picking = canPick && !other;
  const owner = fix?.task ?? linked;
  const after = study && !!owner && afterDue(owner, f.date, f.end);
  const today = iso(new Date());
  const min = move?.late && fix && fix.task.due > today ? fix.task.due : today;
  // when moving, only offer times still ahead, and before the deadline unless planning it late
  const lo = f.date === today ? Math.ceil(nowMinutes() / 5) * 5 : 0;
  const hi = move && !move.late && f.date === fix?.task.due ? toMinutes(fix.task.dueTime ?? "23:59") : 1440;
  const slots = free.map((g) => ({ from: Math.max(g.from, lo), to: Math.min(g.to, hi) })).filter((g) => g.to - g.from >= 30);

  // editing other things on an old block is fine, so only a new time can have "passed"
  const changed = !fix?.session || f.date !== fix.session.date || f.start !== fix.session.start || f.end !== fix.session.end;
  const passed = changed && !!f.start && (f.date < today || (f.date === today && toMinutes(f.start) < nowMinutes() - 5));
  const problem = !study ? "" : !!f.start && !!f.end && !(toMinutes(f.end) > toMinutes(f.start)) ? "End has to be after start"
    : overlap ? `Overlaps ${overlap.label}` : passed ? "That time has passed" : "";

  function save() {
    if (picking && !linked) return Alert.alert("Pick a deadline first.");
    if (!f.title.trim()) return Alert.alert("Add a title.");
    const id = `${Date.now()}`, base = { id, title: f.title.trim(), code: f.code.trim(), done: false };
    const named = { title: f.title.trim(), code: f.code.trim() };
    if (!study) {
      if (isNaN(toMinutes(f.time))) return Alert.alert("Pick a due time.");
      if (fix) onSave(tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, due: f.date, dueTime: f.time } : t)));
      else return setPreview([...tasks, { ...base, due: f.date, dueTime: f.time, sessions: [] }]);
    } else {
      if (!(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Pick a start and end time, with the end after the start.");
      if (overlap) return Alert.alert("That time is taken", `It overlaps ${overlap.label}. Pick a free slot.`);
      if (passed) return Alert.alert("That time has passed", "Pick a later time.");
      const why = move && blocker(f.date, f.start, f.end, taken, move.late ? undefined : fix?.task);
      if (why) return Alert.alert("Pick another time", `That time ${why}.`);
      const session = { id, date: f.date, start: f.start, end: f.end };
      const moved = fix?.session && { ...fix.session, date: f.date, start: f.start, end: f.end };
      const next = moved ? tasks.map((t) => (t.id === fix.task.id ? { ...t, ...named, sessions: t.sessions.map((x) => (x.id === moved.id ? moved : x)) } : t))
        : f.taskId ? tasks.map((t) => (t.id === f.taskId ? { ...t, sessions: [...t.sessions, session] } : t))
        : [...tasks, { ...base, due: "", sessions: [session] }];
      if (!fix) return setPreview(next);
      const free = freeMinutes(f.date, classes, routines, next, events);
      // when editing, only warn if this save takes time away from an overloaded day
      if (isOverloaded(free) && free < freeMinutes(f.date, classes, routines, tasks, events)) {
        const hours = Math.floor(free / 60), mins = free % 60;
        const left = free ? [hours && `${hours} hr`, mins && `${mins} min`].filter(Boolean).join(" ") : "no time";
        return Alert.alert("That’s a packed day", `This leaves you ${left} free on ${new Date(`${f.date}T12:00`).toDateString().slice(0, 10)}.`,
          [{ text: "Pick another day", style: "cancel" }, { text: "Save anyway", onPress: () => { onSave(next); onClose(); } }]);
      }
      onSave(next);
    }
    onClose();
  }

  if (preview) {
    const from = study ? toMinutes(f.start) : Math.min(toMinutes(f.time), 1395);
    const to = study ? toMinutes(f.end) : from + 45;
    return (
      <DayPreview head={`${study ? "Study block" : "Deadline"}: ${f.title.trim()}`} when={`${dayName(f.date)}, ${study ? span(from, to) : clock(f.time)}`}
        days={[{ date: f.date, added: [{ kind: study ? "study" : "due", label: study ? f.title.trim() : `Deadline: ${f.title.trim()}`, from, to }] }]}
        note={after ? "This is after the deadline." : study ? "" : "A deadline doesn’t use up free time."} warn={after}
        classes={classes} routines={routines} tasks={tasks} events={events} free={(date) => freeMinutes(date, classes, routines, preview, events)}
        onYes={() => { onSave(preview); onClose(); }} onBack={() => setPreview(undefined)} />
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{move?.late ? "Plan it late" : move ? `Move “${fix?.task.title}”` : fix ? `Edit “${fix.task.title}”` : study ? "New study block" : "New deadline"}</Text>
      {canPick && <Toggle options={["Deadline", "Something else"]} value={other ? 1 : 0}
        onChange={(i) => { setOther(i === 1); set({ taskId: "", code: "", title: "" }); }} />}
      {!move && <Box title="What">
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
      </Box>}
      {move?.late && <Text style={[ui.body, { color: c.danger }]}>Due {dayName(fix!.task.due)}, {clock(fix!.task.dueTime ?? "23:59")}</Text>}
      <Box title="Day">
        <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
          <Text style={[ui.body, { color: c.text }]}>{dayName(f.date)}</Text>
          <Text accessibilityRole="button" style={action} onPress={move && !move.late ? onClose : () => setCalendar(true)}>Change day</Text>
        </View>
        {/* moving picks its day on the screen before this one */}
        {study && !(move && !move.late) && <WeekPick value={f.date} min={min} due={owner?.due || undefined}
          taken={(date) => takenOn(date, classes, routines, tasks, events, fix?.session?.id)} onPick={(date) => set({ date })} />}
      </Box>
      {calendar && <Calendar value={f.date} min={min} onClose={() => setCalendar(false)} onPick={(date) => { set({ date }); setCalendar(false); }} />}
      <Box title="Time">
        {study ? <>
          {!!move && !move.late && <>
            <View style={{ height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: c.card }}>
              {taken.map((b, i) => <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${b.from / 14.4}%`, width: `${(b.to - b.from) / 14.4}%`, backgroundColor: c.marked }} />)}
            </View>
            <View style={[ui.row, { justifyContent: "space-between" }]}>
              {["12am", "6am", "12pm", "6pm", "12am"].map((t, i) => <Text key={i} style={[ui.body, { fontSize: 11 }]}>{t}</Text>)}
            </View>
          </>}
          <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
            <Text style={ui.head}>{slots.length ? "You’re free" : "No free time this day"}</Text>
            {taken.length > 0 && <Text accessibilityRole="button" accessibilityState={{ expanded: showTaken }} style={[action, { paddingHorizontal: 0 }]}
              onPress={() => setShowTaken(!showTaken)}>See what’s taken {showTaken ? "▴" : "▾"}</Text>}
          </View>
          {showTaken && taken.map((b, i) => <Text key={i} style={[ui.body, { fontSize: 12 }]}>{clock(hm(b.from))}–{clock(hm(Math.min(b.to, 1439)))} · {b.label}</Text>)}
          <View style={[wrap, { paddingLeft: 14 }]}>{slots.map((g) => chip(`${g.from}`, span(g.from, g.to), f.start === hm(g.from),
            () => set({ start: hm(g.from), end: hm(Math.min(g.from + 60, g.to)) })))}</View>
          <View style={[ui.row, { gap: 8 }]}><TimeField small label="Start" value={f.start} onChange={(start) => set({ start })} />
            <TimeField small label="End" value={f.end} startAt={f.start} onChange={(end) => set({ end })} /></View>
          {!!problem && <Text style={[ui.body, { color: c.danger }]}>{problem}</Text>}
        </> : <View style={ui.row}><TimeField label="Due" value={f.time} onChange={(time) => set({ time })} /></View>}
      </Box>
      {after && <Text style={{ color: c.danger }}>This is after the deadline.</Text>}
      <View style={{ opacity: study && (!f.start || !f.end || problem) ? 0.4 : 1 }}><Primary label={after ? "Save as after deadline" : "Save"} onPress={save} /></View>
      {move?.late && fix?.session && <Link label={`Keep original plan: ${dayName(fix.session.date)}, ${clock(fix.session.start)} – ${clock(fix.session.end)}`} onPress={onKeep!} />}
      <Link label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
