import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { busyTimes, ClassEntry, clock, DAYS, freeMinutes, iso, Routine, span, toMinutes, weekDates } from "../lib/schedule";
import { c } from "../lib/theme";
import DayPreview from "./DayPreview";
import TimeField from "./TimeField";
import { Box, Link, Primary, ui } from "./ui";

type Props = { initial?: Routine; classes: ClassEntry[]; routines: Routine[]; onChange: (r: Routine[]) => void; onClose: () => void };
const blank = { id: "", title: "", days: [0, 1, 2, 3, 4, 5, 6], start: "", end: "" };

export default function Routines({ initial, classes, routines, onChange, onClose }: Props) {
  const [f, setF] = useState<Routine>(initial ?? blank);
  const [preview, setPreview] = useState<Routine>();
  const ok = f.title.trim() && f.days.length && !isNaN(toMinutes(f.start)) && !isNaN(toMinutes(f.end)) && toMinutes(f.start) !== toMinutes(f.end);
  const input = (k: "title", hint: string) => (
    <TextInput style={[ui.input, ui.field]} value={f[k]} placeholder={hint} placeholderTextColor={c.muted} onChangeText={(v) => setF({ ...f, [k]: v })} />
  );
  const put = (r: Routine) => {
    onChange([...routines.filter((x) => x.id !== r.id), r]);
    setF(blank);
    setPreview(undefined);
  };

  if (preview) {
    const parts = busyTimes([], [preview]);
    // includes the next morning when it runs past midnight
    const days = [...new Set(parts.map((p) => p.day))].sort().map((day) => ({
      name: DAYS[day], date: iso(weekDates(0)[day]),
      added: parts.filter((p) => p.day === day).map((p) => ({ kind: "routine" as const, label: p.label, from: p.from, to: p.to })),
    }));
    return (
      <DayPreview weekly head={`Everyday: ${preview.title}, ${span(toMinutes(preview.start), toMinutes(preview.end))}`} when={`Every ${days[0].name}`}
        days={days} note={days.length > 1 ? "Tap a day to check it." : ""}
        classes={classes} routines={routines} tasks={[]} events={[]} free={(date) => freeMinutes(date, classes, [...routines, preview], [], [])}
        onYes={() => put(preview)} onBack={() => setPreview(undefined)} />
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>My routine</Text>
      <Box title="What">{input("title", "Sleep, commute, lunch…")}</Box>
      <Box title="Days">
        <View style={ui.row}>
          {DAYS.map((d, i) => (
            <Pressable key={d} style={[ui.chip, f.days.includes(i) && { backgroundColor: c.marked }]}
              onPress={() => setF({ ...f, days: f.days.includes(i) ? f.days.filter((x) => x !== i) : [...f.days, i] })}>
              <Text style={[ui.body, { fontSize: 11 }]}>{d}</Text>
            </Pressable>
          ))}
        </View>
      </Box>
      <Box title="Time"><View style={[ui.row, { gap: 8 }]}><TimeField label="Start" value={f.start} onChange={(start) => setF((old) => ({ ...old, start }))} /><TimeField label="End" value={f.end} startAt={f.start} onChange={(end) => setF((old) => ({ ...old, end }))} /></View></Box>
        {ok ? <Primary label={f.id ? "Save changes" : "Add routine"} onPress={() => {
          const taken = busyTimes(classes, routines.filter((r) => r.id !== f.id));
          const hit = busyTimes([], [f]).map((n) => taken.find((b) => b.day === n.day && n.from < b.to && n.to > b.from)).find(Boolean);
          if (hit) return Alert.alert("That time is taken", `It overlaps ${hit.label} on ${DAYS[hit.day]}.`);
          if (!f.id) return setPreview({ ...f, id: `${Date.now()}` });
          put(f);
        }} /> : <Text style={ui.body}>Fill in a name, pick both times and at least one day.</Text>}
      {routines.length > 0 && <Text style={[ui.head, { marginTop: 8 }]}>Saved</Text>}
      {routines.map((r) => (
        <View key={r.id} style={ui.card}>
          <Text style={ui.head} onPress={() => setF(r)}>{r.title}</Text>
          <Text style={ui.body} onPress={() => setF(r)}>{clock(r.start)}–{clock(r.end)} · {[...r.days].sort().map((d) => DAYS[d]).join(" ")} (tap to edit)</Text>
          <Text style={[ui.body, { color: c.danger }]} onPress={() => onChange(routines.filter((x) => x.id !== r.id))}>Remove</Text>
        </View>
      ))}
      <Link label="Done" onPress={onClose} />
    </ScrollView>
  );
}
