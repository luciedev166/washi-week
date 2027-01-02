import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Placed } from "../lib/overlap";
import { bold, c, font, themed } from "../lib/theme";

const HOUR = 48;
export const GUTTER = 38;
export type Kind = "class" | "routine" | "study" | "quiet" | "due" | "event";
export type Block = { key: string; day: number; from: number; to: number; label: string; kind: Kind; detail?: string; sub?: string; clash?: boolean; late?: boolean; opens?: string; event?: boolean; members?: Block[] };
export const look = themed(() => ({
  class: { backgroundColor: c.class, borderColor: c.classEdge },
  routine: { backgroundColor: c.routine, borderColor: c.routineEdge },
  study: { backgroundColor: c.study, borderColor: c.studyEdge },
  due: { backgroundColor: "#C0453F", borderColor: "#9E332E" },
  quiet: { backgroundColor: c.quiet, borderColor: c.quietEdge },
  event: { backgroundColor: c.event, borderColor: "#9B7FD0" },
}));

export default function WeekGrid({ blocks, onPress }: { blocks: Placed[]; onPress: (b: Block) => void }) {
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
            {blocks.filter((b) => b.day === day && b.kind !== "due").map((b) => {
              // lines left for this block's own text
              const room = b.lines === 0 ? 0 : b.lines - b.chips.length;
              const tall = Math.floor((b.to - b.from) / 15);
              return (
                <Pressable key={b.key} accessibilityLabel={b.label} style={[s.block, look[b.kind], b.clash && { borderColor: c.danger, borderWidth: 2 }, { left: 1 + b.depth * 5, top: (b.from / 60) * HOUR, height: ((b.to - b.from) / 60) * HOUR }]}
                  onPress={() => onPress(b)}>
                  {b.chips.map((u) => (
                    <Text key={u.key} numberOfLines={1} style={[s.chip, look[u.kind], u.kind === "quiet" && { backgroundColor: c.card, borderColor: c.muted }]}>{u.sub && u.kind === "study" ? u.sub : u.label}</Text>
                  ))}
                  {room < 1 ? null : b.kind === "study" ? <>
                    {/* say what it is, so colour isn't the only clue */}
                    {room > 1 && <Text numberOfLines={1} style={s.sub}>{b.late ? "After due:" : "Plan:"}</Text>}
                    <Text numberOfLines={Math.max(1, Math.min(tall - 2, room - (b.sub ? 2 : 1)))} style={s.label}>{b.sub ?? b.label}</Text>
                    {!!b.sub && room > 2 && <Text numberOfLines={1} style={s.sub}>{b.label}</Text>}
                  </> : <>
                    <Text numberOfLines={1} style={[s.label, b.kind === "quiet" && { color: c.muted }]}>{b.label}</Text>
                    {!!b.sub && room > 1 && <Text numberOfLines={Math.max(1, Math.min(tall - 1, room - 1))} style={s.sub}>{b.sub}</Text>}
                  </>}
                </Pressable>
              );
            })}
            {/* deadlines: a line at the exact time, with a small tag sitting on it */}
            {blocks.filter((b) => b.day === day && b.kind === "due").map((b) => {
              const y = (b.from / 60) * HOUR;
              return (
                <Pressable key={b.key} hitSlop={{ top: 6, bottom: 12 }} accessibilityRole="button" onPress={() => onPress(b)} style={[s.due, { top: Math.max(0, y - 28) }]}>
                  <Text numberOfLines={1} style={s.tag}>{b.opens ? b.label : `Due ${b.label}`}</Text>
                  <View style={s.dueLine} />
                </Pressable>
              );
            })}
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
  chip: { alignSelf: "flex-start", maxWidth: "100%", marginBottom: 1, paddingHorizontal: 2, borderWidth: 1, borderRadius: 4, overflow: "hidden", fontFamily: bold, fontSize: 8, lineHeight: 9, color: c.text },
  due: { position: "absolute", left: 0, right: 0, height: 28, justifyContent: "flex-end", alignItems: "flex-end" },
  tag: { maxWidth: "100%", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: "hidden", backgroundColor: "#C0453F", fontFamily: bold, fontSize: 9, lineHeight: 11, color: "#FFFFFF" },
  dueLine: { alignSelf: "stretch", height: 2, backgroundColor: "#C0453F" },
}));
