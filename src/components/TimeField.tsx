import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { clock, toMinutes } from "../lib/schedule";
import { bold, c } from "../lib/theme";
import { Link, Primary, Toggle, ui } from "./ui";

// every 5 minutes, plus 59 for "due at 11:59 PM"
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59];
const two = (n: number) => String(n).padStart(2, "0");

type Props = { label: string; value: string; onChange: (v: string) => void; startAt?: string };

/** a block that opens a 12-hour picker. The value stays "HH:MM" (24-hour) behind the scenes */
export default function TimeField({ label, value, onChange, startAt }: Props) {
  const [picked, setPicked] = useState<number>(); // minutes after midnight, undefined while closed
  const open = () => setPicked([value, startAt ?? "", "08:00"].map(toMinutes).find((m) => !isNaN(m)));
  const close = () => setPicked(undefined);
  const now = picked ?? 0;
  const hour = Math.floor(now / 60) % 12 || 12, minute = now % 60, pm = now >= 720 ? 1 : 0;
  const pick = (h: number, m: number, p: number) => setPicked(((h % 12) + p * 12) * 60 + m);
  const asValue = `${two(Math.floor(now / 60))}:${two(minute)}`;

  const grid = (title: string, list: number[], on: number, text: (n: number) => string, press: (n: number) => void) => (
    <>
      <Text style={ui.head}>{title}</Text>
      <View style={[ui.row, { flexWrap: "wrap", gap: 6 }]}>
        {list.map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${title} ${n}`} accessibilityState={{ selected: n === on }}
            onPress={() => press(n)} style={[ui.chip, { flex: 0, width: "15%", paddingVertical: 10 }, n === on && { backgroundColor: c.marked }]}>
            <Text style={{ fontFamily: bold, color: c.text }}>{text(n)}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} time`} onPress={open} style={[ui.card, { flex: 1, gap: 2, padding: 8 }]}>
        <Text style={[ui.body, { fontSize: 11 }]}>{label}</Text>
        <Text style={{ fontFamily: bold, fontSize: 17, color: value ? c.text : c.muted }}>{value ? clock(value) : "Tap to set"}</Text>
      </Pressable>
      <Modal visible={picked !== undefined} transparent animationType="fade" onRequestClose={close}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0004" }}>
          <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={close} />
          <View style={{ backgroundColor: c.paper, padding: 20, paddingBottom: 36, gap: 10, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
            <Text style={[ui.title, { textAlign: "center" }]}>{label}: {clock(asValue)}</Text>
            <View style={{ alignItems: "center" }}><Toggle options={["AM", "PM"]} value={pm} onChange={(p) => pick(hour, minute, p)} /></View>
            {grid("Hour", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], hour, String, (h) => pick(h, minute, pm))}
            {grid("Minute", MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute], minute, (m) => `:${two(m)}`, (m) => pick(hour, m, pm))}
            <Primary label="Done" onPress={() => { onChange(asValue); close(); }} />
            <Link label="Cancel" onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}
