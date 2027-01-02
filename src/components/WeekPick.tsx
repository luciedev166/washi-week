import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { iso, nowMinutes, weekDates } from "../lib/schedule";
import { bold, c } from "../lib/theme";
import { ui } from "./ui";

const FROM = 360, SPAN = 1440 - FROM; // the bar runs 6am to midnight
const pct = (m: number) => (Math.max(0, m - FROM) / SPAN) * 100;
const noon = (date: string) => new Date(`${date}T12:00`).getTime();

type Props = {
  value: string; min: string; due?: string;
  /** what's taken on a date, earliest first */
  taken: (date: string) => { from: number; to: number }[];
  onPick: (date: string) => void;
};

/** a week at a glance: one solid bar per day, so free time is easy to compare */
export default function WeekPick({ value, min, due, taken, onPick }: Props) {
  // the week that holds the chosen day, as an offset from this week
  const home = Math.floor(Math.round((noon(value) - weekDates(0)[0].getTime()) / 86400000) / 7);
  const [week, setWeek] = useState(home);
  useEffect(() => setWeek(home), [value]);
  const dates = weekDates(week), today = iso(new Date());
  const short = (d: Date) => d.toDateString().slice(4, 10);
  const arrow = { fontFamily: bold, color: c.accent, padding: 8 };

  return (
    <View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text accessibilityRole="button" accessibilityLabel="Previous week" style={arrow} onPress={() => setWeek(week - 1)}>‹</Text>
        <Text style={ui.head}>{short(dates[0])} – {short(dates[6])}</Text>
        <Text accessibilityRole="button" accessibilityLabel="Next week" style={arrow} onPress={() => setWeek(week + 1)}>Next ›</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginLeft: 50, marginRight: 52 }}>
        {["6am", "12pm", "6pm", "12am"].map((t) => <Text key={t} style={[ui.body, { fontSize: 11 }]}>{t}</Text>)}
      </View>
      {dates.map((d) => {
        const date = iso(d), busy = taken(date), past = date < min, isDue = date === due;
        // today, only the time still ahead counts
        let until = date === today ? Math.max(FROM, nowMinutes()) : FROM, free = 0;
        busy.forEach((b) => {
          free += Math.max(0, b.from - until);
          until = Math.max(until, b.to);
        });
        free += Math.max(0, 1440 - until);
        const hours = past ? "" : `${Math.round(free / 6) / 10}h`;
        return (
          <Pressable key={date} disabled={past} onPress={() => onPick(date)} accessibilityRole="button" accessibilityState={{ selected: date === value, disabled: past }}
            accessibilityLabel={`${d.toDateString().slice(0, 10)}, ${past ? "passed" : `${hours} free`}${isDue ? ", due" : ""}`}
            style={[{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7, paddingHorizontal: 4, borderRadius: 8, opacity: past || (due && date > due) ? 0.4 : 1 }, date === value && { backgroundColor: c.marked }]}>
            <Text style={[ui.body, { width: 40, color: c.text }]}>{d.toDateString().slice(0, 3)} {d.getDate()}</Text>
            <View style={{ flex: 1, height: 12, borderRadius: 4, overflow: "hidden", backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
              {busy.filter((b) => b.to > FROM).map((b, i) => (
                <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${pct(b.from)}%`, width: `${pct(b.to) - pct(b.from)}%`, backgroundColor: c.muted }} />
              ))}
            </View>
            <View style={{ width: 42, alignItems: "flex-end" }}>
              {isDue && <Text style={{ fontFamily: bold, fontSize: 10, color: c.danger }}>Due</Text>}
              <Text style={[ui.body, { fontSize: 11 }]}>{hours}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
