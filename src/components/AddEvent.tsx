import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { ClassEntry, clock, dayName, EventItem, hhmm, iso, Routine, takenOn, Task, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import Calendar from "./Calendar";
import TimeField from "./TimeField";
import { Box, Link, Primary, Toggle, ui } from "./ui";

type Props = { event?: EventItem; classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[]; onSave: (e: EventItem) => void; onRemove: (id: string) => void; onClose: () => void };

export default function AddEvent({ event, classes, routines, tasks, events, onSave, onRemove, onClose }: Props) {
  const today = iso(new Date());
  const [f, setF] = useState<EventItem>(event ?? { id: "", title: "", date: today, start: "", end: "" });
  const [timed, setTimed] = useState(!!event?.start);
  const [calendar, setCalendar] = useState(false);
  const set = (patch: Partial<EventItem>) => setF((old) => ({ ...old, ...patch }));

  // what else is on at that time. Only a note: a prelim during class is normal
  const from = toMinutes(f.start), to = toMinutes(f.end);
  const same = !timed || !(to > from) ? [] : takenOn(f.date, classes, routines, tasks, events.filter((e) => e.id !== f.id))
    .filter((b) => from < b.to && to > b.from);

  function save() {
    if (!f.title.trim()) return Alert.alert("Add a name.");
    if (timed && !(toMinutes(f.end) > toMinutes(f.start))) return Alert.alert("Pick a start and end time, with the end after the start.");
    onSave({ ...f, id: f.id || `${Date.now()}`, title: f.title.trim(), start: timed ? f.start : "", end: timed ? f.end : "" });
    onClose();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>{event ? `Edit “${event.title}”` : "New event"}</Text>
      <Box title="What">
        <TextInput style={[ui.input, ui.field]} value={f.title} placeholder="Birthday, prelim, party…" placeholderTextColor={c.muted} maxLength={24}
          onChangeText={(title) => set({ title })} />
      </Box>
      <Box title="Day">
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
        {same.map((b, i) => <Text key={i} style={[ui.body, { fontSize: 12 }]}>Same time as {b.label}, {clock(hhmm(b.from))} – {clock(hhmm(b.to))}</Text>)}
      </Box>
      <Primary label="Save" onPress={save} />
      {event && <Link label="Remove event" onPress={() => Alert.alert(`Remove ${event.title}?`, undefined, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => { onRemove(event.id); onClose(); } },
      ])} />}
      <Link label="Cancel" onPress={onClose} />
    </ScrollView>
  );
}
