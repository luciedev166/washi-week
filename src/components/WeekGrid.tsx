import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ClassEntry, DAYS, toMinutes } from "../lib/schedule";
import { bold, c, font } from "../lib/theme";

const HOUR = 48, GUTTER = 38;

export default function WeekGrid({ entries }: { entries: ClassEntry[] }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.row, { paddingLeft: GUTTER }]}>
        {DAYS.map((d, i) => <Text key={d} style={[s.day, i > 4 && { backgroundColor: c.pink }]}>{d}</Text>)}
      </View>
      <ScrollView contentOffset={{ x: 0, y: HOUR * 6 }}>
        <View style={[s.row, { height: HOUR * 24 }]}>
          <View style={{ width: GUTTER }}>
            {Array.from({ length: 24 }, (_, h) => (
              <Text key={h} style={[s.time, { top: h * HOUR }]}>{h % 12 || 12}{h < 12 ? "am" : "pm"}</Text>
            ))}
          </View>
          {DAYS.map((d, day) => (
            <View key={d} style={[s.col, day > 4 && { backgroundColor: c.pink }]}>
              {Array.from({ length: 48 }, (_, i) => (
                <View key={i} style={[s.slot, (i === 24 || i === 25) && { backgroundColor: c.butter }]} />
              ))}
              {entries.filter((e) => e.day === day).map((e) => (
                <View key={e.id} style={[s.block, {
                  top: (toMinutes(e.start) / 60) * HOUR,
                  height: ((toMinutes(e.end) - toMinutes(e.start)) / 60) * HOUR,
                }]}>
                  <Text style={s.code}>{e.code || e.subject}</Text>
                  <Text style={s.room}>{e.room}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row" },
  day: { flex: 1, textAlign: "center", fontFamily: bold, color: c.text, fontSize: 12, paddingVertical: 6 },
  time: { position: "absolute", right: 4, fontFamily: font, fontSize: 10, color: c.muted },
  col: { flex: 1, borderLeftWidth: 1, borderColor: c.line },
  slot: { height: HOUR / 2, borderBottomWidth: 1, borderColor: c.line },
  block: { position: "absolute", left: 1, right: 1, overflow: "hidden", padding: 2, borderRadius: 6, borderWidth: 1, borderColor: c.accent, backgroundColor: c.marked },
  code: { fontFamily: bold, fontSize: 9, color: c.text },
  room: { fontFamily: font, fontSize: 8, color: c.text },
});
