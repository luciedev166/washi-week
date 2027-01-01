import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { classClashes, ClassEntry, clock, DAYS, hhmm, isValid, Routine } from "../lib/schedule";
import { bold, c, font } from "../lib/theme";
import TimeField from "./TimeField";
import { Button, Link, Primary, ui } from "./ui";

type Props = { draft: ClassEntry[]; others: ClassEntry[]; routines: Routine[]; onChange: (d: ClassEntry[]) => void; onConfirm: () => void; onCancel: () => void };

export default function Review({ draft, others, routines, onChange, onConfirm, onCancel }: Props) {
  const edit = (id: string, patch: Partial<ClassEntry>) => onChange(draft.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const bad = draft.filter((e) => !isValid(e)).length;
  // "others" are saved classes that aren't being edited right now
  const clashes = draft.map((e) => classClashes(e, [...others, ...draft], routines));
  const clashing = clashes.filter((x) => x.length).length;
  const field = (e: ClassEntry, k: "subject" | "code" | "room", label: string) => (
    <TextInput style={[ui.input, ui.field, { flex: 1 }]} value={e[k]} placeholder={label} accessibilityLabel={label}
      placeholderTextColor={c.muted} onChangeText={(v) => edit(e.id, { [k]: v })} />
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>Check your classes</Text>
      {draft.map((e, n) => (
        <View key={e.id} style={{ gap: 8 }}>
          {e.day !== draft[n - 1]?.day && <Text style={ui.title}>{DAYS[e.day] ?? "Day unclear"}</Text>}
          <View style={[ui.box, !isValid(e) && { backgroundColor: c.butter }]}>
          {field(e, "subject", "Subject")}
          <View style={ui.row}>{field(e, "code", "Code")}{field(e, "room", "Room")}</View>
          <View style={ui.row}><TimeField label="Start" value={e.start} onChange={(start) => edit(e.id, { start })} />
            <TimeField label="End" value={e.end} startAt={e.start} onChange={(end) => edit(e.id, { end })} /></View>
          <View style={ui.row}>
            {DAYS.map((d, i) => (
              <Pressable key={d} onPress={() => edit(e.id, { day: i })} style={[ui.chip, e.day === i && { backgroundColor: c.marked }]}>
                <Text style={{ fontFamily: e.day === i ? bold : font, color: c.text, fontSize: 11 }}>{d}</Text>
              </Pressable>
            ))}
          </View>
          {clashes[n].map((b) => (
            <Text key={b.key} style={[ui.body, { color: c.danger }]}>Overlaps {b.label || "another class"}, {clock(hhmm(b.from))} – {clock(hhmm(b.to))}</Text>
          ))}
          {!!e.note && <Text style={ui.body}>Please check: {e.note}</Text>}
          <Text style={ui.body} onPress={() => onChange(draft.filter((x) => x.id !== e.id))}>Remove class</Text>
          </View>
        </View>
      ))}
      <Button label="Add a class" onPress={() => onChange([...draft, { id: `${Date.now()}`, subject: "", code: "", day: -1, start: "", end: "", room: "", note: "" }])} />
      {bad > 0 && <Text style={ui.body}>Fix the name, day or time on the {bad} highlighted to save.</Text>}
      {clashing > 0 && <Text style={[ui.body, { color: c.danger }]}>{clashing === 1 ? "1 class overlaps" : `${clashing} classes overlap`} something. You can still save.</Text>}
      {bad === 0 && <Primary label="Save schedule" onPress={onConfirm} />}
      <Link label="Discard draft" onPress={onCancel} />
    </ScrollView>
  );
}
