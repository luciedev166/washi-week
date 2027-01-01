import { Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { ClassEntry, DAYS, dayName, EventItem, eventsOn, freeMinutes, isOverloaded, iso, Routine, Task } from "../lib/schedule";
import { c } from "../lib/theme";
import { ui } from "./ui";

/** switches between week and month; shows the icon of the view you'd go to */
export const ViewButton = ({ week, onPress }: { week?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={week ? "Week view" : "Month view"} onPress={onPress}
    style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: c.soft, alignItems: "center", justifyContent: "center" }}>
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.text} strokeWidth={2}>
      <Rect x={3} y={5} width={18} height={16} rx={3} />
      <Path d={week ? "M9 5v16M15 5v16" : "M3 10h18M8 3v4M16 3v4"} />
    </Svg>
  </Pressable>
);

type Props = {
  month: Date; classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[];
  onMonth: (d: Date) => void; onWeek: () => void; onDay: (date: string) => void;
};

const dot = (color: string) => <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />;
const ring = { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "transparent", alignItems: "center" as const, justifyContent: "center" as const };

export default function MonthView({ month, classes, routines, tasks, events, onMonth, onWeek, onDay }: Props) {
  const y = month.getFullYear(), m = month.getMonth(), today = iso(new Date());
  const before = (new Date(y, m, 1).getDay() + 6) % 7;
  const count = Math.ceil((before + new Date(y, m + 1, 0).getDate()) / 7) * 7;
  const arrow = (label: string, by: number, name: string) => (
    <Text accessibilityRole="button" accessibilityLabel={name} style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => onMonth(new Date(y, m + by, 1, 12))}>{label}</Text>
  );
  const key = (mark: React.ReactNode, label: string) => (
    <View style={[ui.row, { alignItems: "center" }]}>{mark}<Text style={[ui.body, { fontSize: 12 }]}>{label}</Text></View>
  );
  return (
    <ScrollView>
      <View style={{ flexDirection: "row", alignItems: "center", padding: 8 }}>
        <View style={[ui.row, { alignItems: "center" }]}>
          {arrow("‹", -1, "Previous month")}
          <Text style={ui.head} onPress={() => onMonth(new Date())}>{month.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</Text>
          {arrow("›", 1, "Next month")}
          <ViewButton week onPress={onWeek} />
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 4 }}>
        {DAYS.map((d) => <Text key={d} style={[ui.body, { width: `${100 / 7}%`, textAlign: "center", fontSize: 11 }]}>{d}</Text>)}
        {Array.from({ length: count }, (_, i) => {
          const d = new Date(y, m, 1 - before + i, 12), date = iso(d), inside = d.getMonth() === m;
          const marks = inside;
          const names = marks ? eventsOn(date, events).map((e) => e.title) : [];
          const due = marks && tasks.some((t) => !t.done && t.due === date);
          const study = marks && tasks.some((t) => !t.done && t.sessions.some((x) => !x.done && x.date === date));
          const over = marks && date >= today && isOverloaded(freeMinutes(date, classes, routines, tasks, events));
          return (
            <Pressable key={date} disabled={!inside} accessibilityRole="button" onPress={() => onDay(date)}
              accessibilityLabel={[dayName(date), due && "deadline", study && "study block", over && "overloaded", ...names].filter(Boolean).join(", ")}
              style={{ width: `${100 / 7}%`, height: 100, alignItems: "center", paddingTop: 4, gap: 2, paddingHorizontal: 1 }}>
              <View style={[ring, date === today && { backgroundColor: c.marked }, over && { borderColor: c.danger }]}>
                <Text style={[ui.head, !inside && { color: c.muted, opacity: 0.5 }]}>{d.getDate()}</Text>
              </View>
              <View style={[ui.row, { gap: 3, height: 7 }]}>{due && dot(c.danger)}{study && dot(c.studyEdge)}</View>
              {names.slice(0, 2).map((name, n) => (
                <View key={n} style={{ alignSelf: "stretch", backgroundColor: c.event, borderRadius: 4, paddingHorizontal: 2 }}>
                  <Text numberOfLines={1} ellipsizeMode="clip" style={[ui.body, { fontSize: 10, color: c.text }]}>{name}</Text>
                </View>
              ))}
              {names.length > 2 && <Text style={[ui.head, { fontSize: 10 }]}>+{names.length - 2}</Text>}
            </Pressable>
          );
        })}
      </View>
      <View style={[ui.row, { justifyContent: "center", flexWrap: "wrap", gap: 14, padding: 12 }]}>
        {key(dot(c.danger), "Deadline")}
        {key(dot(c.studyEdge), "Study block")}
        {key(<View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: c.danger }} />, "Overloaded")}
        {key(<View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c.event }} />, "Event")}
      </View>
    </ScrollView>
  );
}
