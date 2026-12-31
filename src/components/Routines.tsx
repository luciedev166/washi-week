import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { busyTimes, ClassEntry, DAYS, Routine, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import { Box, Link, Primary, ui } from "./ui";

type Props = { initial?: Routine; classes: ClassEntry[]; routines: Routine[]; onChange: (r: Routine[]) => void; onClose: () => void };
const blank = { id: "", title: "", days: [0, 1, 2, 3, 4, 5, 6], start: "", end: "" };

export default function Routines({ initial, classes, routines, onChange, onClose }: Props) {
  const [f, setF] = useState<Routine>(initial ?? blank);
  const ok = f.title.trim() && f.days.length && !isNaN(toMinutes(f.start)) && !isNaN(toMinutes(f.end)) && toMinutes(f.start) !== toMinutes(f.end);
  const input = (k: "title" | "start" | "end", hint: string) => (
    <TextInput style={[ui.input, ui.field, k !== "title" && { flex: 1 }]} value={f[k]} placeholder={hint} placeholderTextColor={c.muted} onChangeText={(v) => setF({ ...f, [k]: v })} />
  );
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
      <Box title="Time"><View style={[ui.row, { gap: 8 }]}>{input("start", "Start 22:00")}{input("end", "End 06:00")}</View></Box>
        {ok ? <Primary label={f.id ? "Save changes" : "Add routine"} onPress={() => {
          const taken = busyTimes(classes, routines.filter((r) => r.id !== f.id));
          const hit = busyTimes([], [f]).map((n) => taken.find((b) => b.day === n.day && n.from < b.to && n.to > b.from)).find(Boolean);
          if (hit) return Alert.alert("That time is taken", `It overlaps ${hit.label} on ${DAYS[hit.day]}.`);
          onChange([...routines.filter((r) => r.id !== f.id), { ...f, id: f.id || `${Date.now()}` }]);
          setF(blank);
        }} /> : <Text style={ui.body}>Fill in a name, 24-hour times and at least one day.</Text>}
      {routines.length > 0 && <Text style={[ui.head, { marginTop: 8 }]}>Saved</Text>}
      {routines.map((r) => (
        <View key={r.id} style={ui.card}>
          <Text style={ui.head} onPress={() => setF(r)}>{r.title}</Text>
          <Text style={ui.body} onPress={() => setF(r)}>{r.start}–{r.end} · {[...r.days].sort().map((d) => DAYS[d]).join(" ")} (tap to edit)</Text>
          <Text style={[ui.body, { color: c.danger }]} onPress={() => onChange(routines.filter((x) => x.id !== r.id))}>Remove</Text>
        </View>
      ))}
      <Link label="Done" onPress={onClose} />
    </ScrollView>
  );
}
