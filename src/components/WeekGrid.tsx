import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { bold, c, font } from "../lib/theme";

const HOUR = 48;
export const GUTTER = 38;
export type Kind = "class" | "routine" | "study" | "quiet" | "due";
export type Block = { key: string; day: number; from: number; to: number; label: string; kind: Kind; detail?: string; sub?: string; clash?: boolean };
const clock = (m: number) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, "0")}`;
const look = {
  class: { backgroundColor: "#DCE8D8", borderColor: "#8FA888" },
  routine: { backgroundColor: "#EFE9DC", borderColor: "#BFB39B" },
  study: { backgroundColor: "#FFE08A", borderColor: "#D9B23F" },
  due: { backgroundColor: "#C0453F", borderColor: "#9E332E" },
  quiet: { backgroundColor: "#EEEDE9", borderColor: "#DAD8D2" },
};

export default function WeekGrid({ blocks }: { blocks: Block[] }) {
  return (
    <ScrollView contentOffset={{ x: 0, y: HOUR * 6 }}>
      <View style={[s.row, { height: HOUR * 24 }]}>
        <View style={{ width: GUTTER }}>
          {Array.from({ length: 24 }, (_, h) => (
            <Text key={h} style={[s.time, { top: h * HOUR }]}>{h % 12 || 12}{h < 12 ? "am" : "pm"}</Text>
          ))}
        </View>
        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
          <View key={day} style={[s.col, day > 4 && { backgroundColor: c.pink }]}>
            {Array.from({ length: 24 }, (_, i) => <View key={i} style={s.slot} />)}
            {blocks.filter((b) => b.day === day).map((b) => (
              <Pressable key={b.key} style={[s.block, look[b.kind], b.clash && { borderColor: "#C0453F", borderWidth: 2.5 }, { top: (b.from / 60) * HOUR, height: ((b.to - b.from) / 60) * HOUR }]}
                onPress={() => Alert.alert(b.sub ? `${b.label}: ${b.sub}` : b.label, b.detail ?? `${clock(b.from)} – ${clock(b.to)}`)}>
                <Text numberOfLines={1} style={[s.label, b.kind === "quiet" && { color: c.muted }, b.kind === "due" && { color: "#fff" }]}>{b.label}</Text>
                {!!b.sub && <Text numberOfLines={Math.max(1, Math.floor((b.to - b.from) / 15) - 1)} style={[s.sub, b.kind === "due" && { color: "#fff" }]}>{b.sub}</Text>}
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row" },
  time: { position: "absolute", right: 4, fontFamily: font, fontSize: 10, color: c.muted },
  col: { flex: 1, borderLeftWidth: 1, borderColor: c.line },
  slot: { height: HOUR, borderBottomWidth: 1, borderColor: c.line },
  block: { position: "absolute", left: 1, right: 1, overflow: "hidden", paddingHorizontal: 2, paddingTop: 1, borderRadius: 6, borderWidth: 1 },
  label: { fontFamily: bold, fontSize: 9, lineHeight: 10, color: c.text },
  sub: { fontFamily: font, fontSize: 8, lineHeight: 10, color: c.text },
});
