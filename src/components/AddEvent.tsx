import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { ClassEntry, dayName, EventItem, eventsOn, freeMinutes, iso, nowMinutes, Routine, span, takenOn, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import Calendar from "./Calendar";
import DayPreview from "./DayPreview";
import TimeField from "./TimeField";
import { Box, Link, Primary, Toggle, ui } from "./ui";

type Meeting = { date: string; start: string; end: string };
const key = (m: Meeting) => `${m.date} ${m.start}`;

type Props = { event?: EventItem; classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[]; onSave: (list: EventItem[]) => void; onRemove: (id: string) => void; onClose: () => void };

export default function AddEvent({ event, classes, routines, tasks, events, onSave, onRemove, onClose }: Props) {
  const today = iso(new Date());
  const [f, setF] = useState<EventItem>(event ?? { id: "", title: "", date: today, start: "", end: "" });
  const [timed, setTimed] = useState(!!event?.start);
  const [calendar, setCalendar] = useState(false);
  const [preview, setPreview] = useState<EventItem[]>();
  const set = (patch: Partial<EventItem>) => setF((old) => ({ ...old, ...patch }));

  // linking to a class is optional, so nothing is picked to start with
  const [course, setCourse] = useState("");
  const [more, setMore] = useState(false);
  const name = (e: ClassEntry) => e.code || e.subject;
  const courses = [...new Set(classes.map(name))];
  // the picked class's meetings for the rest of this year, skipping days off
  const meetings: Meeting[] = [];
  for (let i = 0; course && i < 366; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    if (d.getFullYear() !== Number(today.slice(0, 4))) break;
    const date = iso(d);
    if (eventsOn(date, []).some((e) => e.builtIn === "Holiday")) continue;
    classes.filter((e) => name(e) === course && e.day === (d.getDay() + 6) % 7 && toMinutes(e.end) > toMinutes(e.start) && (i > 0 || toMinutes(e.end) > nowMinutes()))
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
      .forEach((e) => meetings.push({ date, start: e.start, end: e.end }));
  }
  // meetings tapped. With two or more, each one becomes its own event at its own time
  const [picked, setPicked] = useState<Meeting[]>([]);
  const many = picked.length > 1;
  function choose(next: Meeting[]) {
    setPicked(next);
    if (next.length === 1) set(next[0]);
    else if (!next.length) set({ date: event?.date ?? today, start: event?.start ?? "", end: event?.end ?? "" });
    setTimed(next.length > 0 || !!event?.start);
  }
  // with one, it's only selected while the form still says that day and time
  const selected = many ? picked : meetings.filter((m) => timed && m.date === f.date && m.start === f.start && m.end === f.end).slice(0, 1);
  const isOn = (m: Meeting) => selected.some((x) => key(x) === key(m));
  // an event being edited can only move to one meeting
  const tap = (m: Meeting) => choose(isOn(m) ? selected.filter((x) => key(x) !== key(m))
    : event ? [m] : [...selected, m].sort((a, b) => key(a).localeCompare(key(b))));
  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={press}
      style={[ui.chip, { flex: 0, paddingHorizontal: 12 }, on && { backgroundColor: c.marked }]}>
      <Text style={[ui.body, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
  const row = (m: Meeting) => (
    <Pressable key={key(m)} accessibilityRole="button" accessibilityState={{ selected: isOn(m) }} onPress={() => tap(m)}
      style={[ui.chip, { flex: 0 }, isOn(m) && { backgroundColor: c.marked }]}>
      <Text style={[ui.body, { color: c.text }]}>{dayName(m.date)} · {span(toMinutes(m.start), toMinutes(m.end))}</Text>
    </Pressable>
  );
  const wrap = [ui.row, { flexWrap: "wrap" as const }];

  // what else is on at that time. Only a note: a prelim during class is normal
  const from = toMinutes(f.start), to = toMinutes(f.end);
  const same = !timed || !(to > from) ? [] : takenOn(f.date, classes, routines, tasks, events.filter((e) => e.id !== f.id))
    .filter((b) => from < b.to && to > b.from);

  function save() {
    if (!f.title.trim()) return Alert.alert("Add a name.");
    if (!many && timed && !(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Pick a start and end time, with the end after the start.");
    const title = f.title.trim(), id = `${Date.now()}`;
    const list: EventItem[] = many
      ? picked.map((m, n) => ({ ...m, id: `${id}-${n}`, title }))
      : [{ ...f, id: f.id || id, title, start: timed ? f.start : "", end: timed ? f.end : "" }];
    // new ones are shown on their days first
    if (!event) return setPreview(list);
    onSave(list);
    onClose();
  }
  const overlaps = same.map((b) => `Same time as ${b.label}, ${span(b.from, b.to)}`);

  if (preview) {
    const dates = [...new Set(preview.map((e) => e.date))], one = preview.length === 1;
    const times = (e: EventItem) => (e.start ? span(toMinutes(e.start), toMinutes(e.end)) : "all day");
    return (
      <DayPreview head={`Event: ${preview[0].title}`} when={`${dayName(preview[0].date)}, ${preview.map(times).join(" and ")}`}
        days={dates.map((date) => ({ date, name: dayName(date), added: preview.filter((e) => e.date === date)
          .map((e) => ({ kind: "event" as const, label: e.title, ...(e.start && { from: toMinutes(e.start), to: toMinutes(e.end) }) })) }))}
        note={one ? overlaps.join("\n") : dates.length > 1 ? "Tap a day to check it." : ""} yes={one ? undefined : "Yes, add them"}
        classes={classes} routines={routines} tasks={tasks} events={events} free={(date) => freeMinutes(date, classes, routines, tasks, [...events, ...preview])}
        onYes={() => { onSave(preview); onClose(); }} onBack={() => setPreview(undefined)} />
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{event ? `Edit “${event.title}”` : "New event"}</Text>
      {courses.length > 0 && <Box title="For a class? (optional)">
        <View style={wrap}>{courses.map((x) => chip(x, course === x, () => { setCourse(course === x ? "" : x); setMore(false); if (selected.length) choose([]); }))}</View>
        {!!course && <>
          {more
            // its own little scroller, so a long list doesn't stretch the form
            ? <ScrollView nestedScrollEnabled persistentScrollbar style={{ maxHeight: 220, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper }} contentContainerStyle={{ padding: 8, gap: 6 }}>
              {meetings.map((m, i) => <View key={key(m)} style={{ gap: 6 }}>
                {m.date.slice(0, 7) !== meetings[i - 1]?.date.slice(0, 7) && <Text style={[ui.head, { fontSize: 12 }]}>{new Date(`${m.date}T12:00`).toLocaleString("en", { month: "long" })}</Text>}
                {row(m)}
              </View>)}
            </ScrollView>
            // closed: the next three, plus anything picked further down
            : meetings.filter((m, i) => i < 3 || isOn(m)).map(row)}
          {meetings.length > 3 && <Link label={more ? "Fewer dates" : "More dates"} onPress={() => setMore(!more)} />}
          {!meetings.length && <Text style={ui.body}>No more classes this year.</Text>}
        </>}
      </Box>}
      <Box title="What">
        <TextInput style={[ui.input, ui.field]} value={f.title} placeholder="Birthday, prelim, party…" placeholderTextColor={c.muted} maxLength={24}
          onChangeText={(title) => set({ title })} />
      </Box>
      {!many && <><Box title="Day">
        <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
          <Text style={ui.head}>{dayName(f.date)}</Text>
          <Link label="Change day" onPress={() => setCalendar(true)} />
        </View>
      </Box>
      {calendar && <Calendar value={f.date} min={event && event.date < today ? event.date : today} onClose={() => setCalendar(false)} onPick={(date) => { set({ date }); setCalendar(false); }} />}
      <Box title="Time">
        <Toggle options={["All day", "Set time"]} value={timed ? 1 : 0} onChange={(i) => setTimed(i === 1)} />
        <Text style={[ui.body, { fontSize: 12 }]}>All day: birthdays, holidays. Set time: workshops, prefinals.</Text>
        {timed && <View style={[ui.row, { gap: 8 }]}><TimeField label="Start" value={f.start} onChange={(start) => set({ start })} />
          <TimeField label="End" value={f.end} startAt={f.start} onChange={(end) => set({ end })} /></View>}
        {overlaps.map((text, i) => <Text key={i} style={[ui.body, { fontSize: 12 }]}>{text}</Text>)}
      </Box></>}
      <Primary label="Save" onPress={save} />
      {event && <Link label="Remove event" onPress={() => Alert.alert(`Remove ${event.title}?`, undefined, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => { onRemove(event.id); onClose(); } },
      ])} />}
      <Link label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
