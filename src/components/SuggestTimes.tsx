import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { dayName, toMinutes } from "../lib/schedule";
import { longest, oneSitting, Plan, Slot, span, splitUp } from "../lib/suggest";
import { bold, c } from "../lib/theme";
import TimeField, { howLong } from "./TimeField";
import { Link, Primary, ui } from "./ui";

type Props = { plan: Plan; onPick: (s: Slot) => void; onAdd: (s: Slot[]) => void; onClose: () => void };

export default function SuggestTimes({ plan, onPick, onAdd, onClose }: Props) {
  const [length, setLength] = useState("01:00");
  const [late, setLate] = useState(false);
  const [split, setSplit] = useState<boolean>(); // undefined lets the length decide
  const p = { ...plan, late };
  const minutes = Math.max(15, toMinutes(length));
  const singles = oneSitting(p, minutes);
  const splitting = minutes >= 60 && (split ?? (minutes > 180 || !singles.length));
  const blocks = splitting ? splitUp(p, minutes) : [];
  const got = blocks.reduce((sum, s) => sum + s.to - s.from, 0);
  const most = !singles.length ? longest(p) : undefined;
  const before = p.due && !late ? ` before ${dayName(p.due)}` : "";

  const row = (s: Slot, press?: () => void, note = "") => (
    <Pressable key={`${note}${s.date}-${s.from}`} disabled={!press} onPress={press} style={[ui.card, { gap: 0, padding: 8 }]}>
      <Text style={ui.head}>{note}{dayName(s.date)}</Text>
      <Text style={ui.body}>{span(s.from, s.to)}{s.tight ? " · makes the day Overloaded" : ""}</Text>
    </Pressable>
  );
  const action = (text: string, press: () => void) => <Text accessibilityRole="button" onPress={press} style={{ fontFamily: bold, color: c.accent, textAlign: "center", padding: 8 }}>{text}</Text>;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "center", padding: 16, backgroundColor: "#0006" }}>
        <ScrollView style={{ flexGrow: 0, borderRadius: 24, backgroundColor: c.paper }} contentContainerStyle={{ padding: 16, gap: 8 }}>
          <Text style={ui.head}>Suggestions</Text>
          <View style={ui.row}><TimeField duration label="How long?" value={length} onChange={(v) => { setLength(v); setSplit(undefined); }} /></View>
          {late && <Text style={[ui.body, { color: c.danger }]}>These are after the deadline.</Text>}
          {splitting ? <>
            {got > 0 && <Text style={ui.body}>{got < minutes ? `Only ${howLong(got)} of ${howLong(minutes)} fits${before}` : `Split into ${blocks.length} block${blocks.length > 1 ? "s" : ""}`}</Text>}
            {blocks.map((s) => row(s))}
            {got > 0 && <Primary label={`Add ${blocks.length} block${blocks.length > 1 ? "s" : ""}`} onPress={() => onAdd(blocks)} />}
          </> : singles.map((s) => row(s, () => onPick(s)))}
          {!singles.length && !got && <Text style={ui.body}>No {howLong(minutes)} slot{before}.</Text>}
          {most && row(most, () => onPick(most), `Longest free, ${howLong(most.to - most.from)}: `)}
          {minutes >= 60 && singles.length > 0 && action(splitting ? "Show one sitting" : "Split it up instead", () => setSplit(!splitting))}
          {!!p.due && !late && !singles.length && got < minutes && action("Plan it late", () => setLate(true))}
          <Link label="Close" onPress={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
}
