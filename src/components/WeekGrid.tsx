import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { bold, c, font, themed } from "../lib/theme";

const HOUR = 48;
export const GUTTER = 38;
export type Kind = "class" | "routine" | "study" | "quiet" | "due" | "event";
export type Block = { key: string; day: number; from: number; to: number; label: string; kind: Kind; detail?: string; sub?: string; clash?: boolean; late?: boolean; opens?: string };
export const look = themed(() => ({
  class: { backgroundColor: c.class, borderColor: c.classEdge },
  routine: { backgroundColor: c.routine, borderColor: c.routineEdge },
  study: { backgroundColor: c.study, borderColor: c.studyEdge },
  due: { backgroundColor: "#C0453F", borderColor: "#9E332E" },
  quiet: { backgroundColor: c.quiet, borderColor: c.quietEdge },
  event: { backgroundColor: c.event, borderColor: "#9B7FD0" },
}));

export default function WeekGrid({ blocks, onPress }: { blocks: Block[]; onPress: (b: Block) => void }) {
  return (
    <ScrollView contentOffset={{ x: 0, y: HOUR * 6 }}>
      <View style={[s.row, { height: HOUR * 24 }]}>
        <View style={{ width: GUTTER }}>
          {Array.from({ length: 24 }, (_, h) => (
            <Text key={h} style={[s.time, { top: h * HOUR }]}>{h % 12 || 12}{h < 12 ? "am" : "pm"}</Text>
          ))}
        </View>
        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
          <View key={day} style={s.col}>
            {Array.from({ length: 24 }, (_, i) => <View key={i} style={s.slot} />)}
            {blocks.filter((b) => b.day === day).map((b) => (
              <Pressable key={b.key} style={[s.block, look[b.kind], b.clash && { borderColor: c.danger, borderWidth: 2.5 }, { top: (b.from / 60) * HOUR, height: ((b.to - b.from) / 60) * HOUR }]}
                onPress={() => onPress(b)}>
                {b.kind === "study" || b.kind === "due" ? <>
                  {/* say what it is, so colour isn't the only clue */}
                  <Text numberOfLines={1} style={[s.sub, b.kind === "due" && { color: "#fff" }]}>{b.opens ? "Due:" : b.kind === "due" ? "Deadline:" : b.late ? "After due:" : "Plan:"}</Text>
                  <Text numberOfLines={Math.max(1, Math.floor((b.to - b.from) / 15) - 2)} style={[s.label, b.kind === "due" && { color: "#fff" }]}>{b.sub ?? b.label}</Text>
                  {!!b.sub && <Text numberOfLines={1} style={[s.sub, b.kind === "due" && { color: "#fff" }]}>{b.label}</Text>}
                </> : <>
                  <Text numberOfLines={1} style={[s.label, b.kind === "quiet" && { color: c.muted }]}>{b.label}</Text>
                  {!!b.sub && <Text numberOfLines={Math.max(1, Math.floor((b.to - b.from) / 15) - 1)} style={s.sub}>{b.sub}</Text>}
                </>}
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = themed(() => StyleSheet.create({
  row: { flexDirection: "row" },
  time: { position: "absolute", right: 4, fontFamily: font, fontSize: 10, color: c.muted },
  col: { flex: 1, borderLeftWidth: 1, borderColor: c.line },
  slot: { height: HOUR, borderBottomWidth: 1, borderColor: c.line },
  block: { position: "absolute", left: 1, right: 1, overflow: "hidden", paddingHorizontal: 2, paddingTop: 1, borderRadius: 6, borderWidth: 1 },
  label: { fontFamily: bold, fontSize: 9, lineHeight: 10, color: c.text },
  sub: { fontFamily: font, fontSize: 8, lineHeight: 10, color: c.text },
}));
