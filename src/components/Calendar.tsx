import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { iso } from "../lib/schedule";
import { c } from "../lib/theme";
import { Link, ui } from "./ui";

type Props = { value: string; min: string; onPick: (date: string) => void; onClose: () => void };

/** month view, Monday first; dates before min can't be picked */
export default function Calendar({ value, min, onPick, onClose }: Props) {
  const [month, setMonth] = useState(() => new Date(`${value > min ? value : min}T12:00`));
  const y = month.getFullYear(), m = month.getMonth();
  const cells = [...Array((new Date(y, m, 1).getDay() + 6) % 7).fill(0), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => i + 1)];
  const arrow = (label: string, by: number, name: string) => (
    <Text accessibilityRole="button" accessibilityLabel={name} style={[ui.title, { paddingHorizontal: 16 }]} onPress={() => setMonth(new Date(y, m + by, 1, 12))}>{label}</Text>
  );
  const cell = { width: `${100 / 7}%` as const, height: 44, alignItems: "center" as const, justifyContent: "center" as const, borderRadius: 10 };
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "center", padding: 16, backgroundColor: "#0007" }}>
        <View style={[ui.card, { backgroundColor: c.paper }]}>
          <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
            {arrow("‹", -1, "Previous month")}
            <Text style={ui.head}>{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</Text>
            {arrow("›", 1, "Next month")}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <View key={d} style={cell}><Text style={[ui.body, { fontSize: 11 }]}>{d}</Text></View>)}
            {cells.map((n, i) => {
              const date = n ? iso(new Date(y, m, n, 12)) : "";
              return (
                <Pressable key={i} disabled={!n || date < min} style={[cell, date === value && { backgroundColor: c.marked }]} onPress={() => onPick(date)}>
                  <Text style={[ui.head, date < min && { color: c.muted, opacity: 0.45 }]}>{n || ""}</Text>
                </Pressable>
              );
            })}
          </View>
          <Link label="Cancel" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
