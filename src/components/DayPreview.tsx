import { useEffect, useState } from "react";
import { BackHandler, Pressable, Text, View } from "react-native";
import { ClassEntry, EventItem, eventsOn, freeText, isOverloaded, Routine, takenOn, Task, toMinutes } from "../lib/schedule";
import { bold, c, font } from "../lib/theme";
import { Primary, ui } from "./ui";
import { look } from "./WeekGrid";

/** what's being added. No times means it lasts all day */
export type Added = { kind: "class" | "study" | "due" | "event" | "routine"; label: string; from?: number; to?: number };
export type PreviewDay = { date: string; name?: string; added: Added[] };

type Piece = { from: number; to: number; label: string; kind?: Added["kind"] };
const hits = (a: Piece, b: Piece) => a.from < b.to && a.to > b.from;

/** things sharing a time get their own column, so one never hides another. Earlier in the list means further left */
const columns = (list: Piece[]) => {
  const placed: (Piece & { col: number; of: number })[] = [];
  list.forEach((p) => {
    let col = 0;
    while (placed.some((x) => x.col === col && hits(x, p))) col++;
    placed.push({ ...p, col, of: 1 });
  });
  let run: typeof placed = [], end = 0;
  [...placed].sort((a, b) => a.from - b.from).forEach((p) => {
    if (p.from >= end) run = [];
    run.push(p);
    end = Math.max(end, p.to);
    const of = Math.max(...run.map((x) => x.col)) + 1;
    run.forEach((x) => (x.of = of));
  });
  return placed;
};

type Props = {
  head: string; when?: string; days: PreviewDay[]; note?: string; warn?: boolean;
  yes?: string;
  /** classes and routines repeat, so one-off things like holidays are left out */
  weekly?: boolean;
  classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[];
  /** free minutes on a date once this is added */
  free: (date: string) => number;
  onYes: () => void; onBack: () => void;
};

/** "Are you sure?": one whole day, everything greyed out except the new thing */
export default function DayPreview({ head, when, days, note, warn, yes = "Yes, add it", weekly, classes, routines, tasks, events, free, onYes, onBack }: Props) {
  const [i, setI] = useState(0);
  const { date, name, added } = days[i];
  // the phone's back button goes back to the form, not out of the app
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { onBack(); return true; });
    return () => sub.remove();
  }, [onBack]);

  const old = [
    ...takenOn(date, classes, routines, tasks, events),
    ...tasks.filter((t) => !t.done && t.due === date).map((t) => {
      const from = Math.min(toMinutes(t.dueTime ?? "23:59"), 1395);
      return { from, to: from + 45, label: `Deadline: ${t.title}` };
    }),
  ].sort((a, b) => a.from - b.from);
  const timed = added.filter((a) => a.from !== undefined) as Required<Added>[];
  const oldAllDay = weekly ? [] : eventsOn(date, events).filter((e) => !e.start);
  const newAllDay = added.filter((a) => a.from === undefined);

  const block = (key: string, label: string, from: number, to: number, style: object, color: string, family: string) => (
    <View key={key} style={[{ position: "absolute", left: 0, right: 0, top: `${from / 14.4}%`, height: `${(to - from) / 14.4}%`, minHeight: 14, overflow: "hidden", justifyContent: "center", paddingHorizontal: 6, borderRadius: 6, borderWidth: 1 }, style]}>
      <Text numberOfLines={1} style={{ fontFamily: family, fontSize: 11, lineHeight: 13, color }}>{label}</Text>
    </View>
  );
  const strip = (label: string, style: object, color: string, family: string) => (
    <View style={[{ borderRadius: 6, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2 }, style]}>
      <Text style={{ fontFamily: family, fontSize: 11, color }}>All day: {label}</Text>
    </View>
  );
  const fresh = (kind: Added["kind"]) => [kind === "routine" ? { backgroundColor: c.routineEdge } : look[kind], { borderColor: c.text, borderWidth: 2 }];
  const left = free(date);

  return (
    <View style={{ flex: 1, padding: 16, gap: 8, backgroundColor: c.paper }}>
      <Text style={ui.title}>Are you sure?</Text>
      <View>
        <Text style={ui.head}>{head}</Text>
        {!!when && days.length === 1 && <Text style={ui.body}>{when}</Text>}
      </View>
      {days.length > 1 && <View style={ui.row}>
        {days.map((d, n) => (
          <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: n === i }} onPress={() => setI(n)}
            style={[ui.chip, n === i && { backgroundColor: c.marked }]}>
            <Text style={{ fontFamily: bold, color: isOverloaded(free(d.date)) ? c.danger : n === i ? c.text : c.accent }}>{d.name}</Text>
          </Pressable>
        ))}
      </View>}
      <Text style={[ui.head, isOverloaded(left) && { color: c.danger }]}>{name ? `${name}: ` : ""}{freeText(left)}{isOverloaded(left) ? " · Overloaded" : ""}</Text>
      {oldAllDay.length > 0 && strip(oldAllDay.map((e) => e.title).join(", "), look.quiet, c.muted, font)}
      {newAllDay.map((a) => <View key={a.label}>{strip(a.label, fresh(a.kind), c.text, bold)}</View>)}

      <View style={{ flex: 1, flexDirection: "row" }}>
        <View style={{ width: 40 }}>
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
            <Text key={h} style={{ position: "absolute", top: `${h / 0.24}%`, fontFamily: font, fontSize: 11, color: c.muted }}>{h % 12 || 12}{h < 12 ? "am" : "pm"}</Text>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          {Array.from({ length: 24 }, (_, h) => <View key={h} style={{ position: "absolute", left: 0, right: 0, top: `${h / 0.24}%`, borderTopWidth: 1, borderColor: c.line }} />)}
          {/* old things are listed first, so the new one ends up on the right */}
          {columns([...old, ...timed]).map((b, n) => {
            const at = { left: `${(b.col / b.of) * 100}%`, right: `${100 - ((b.col + 1) / b.of) * 100}%` };
            return b.kind
              ? block(`${n}`, b.label, b.from, b.to, [...fresh(b.kind), at], b.kind === "due" ? "#FFFFFF" : c.text, bold)
              : block(`${n}`, b.label, b.from, b.to, [look.quiet, at], c.muted, font);
          })}
        </View>
      </View>

      {!!note && <Text style={[ui.body, warn && { color: c.danger }]}>{note}</Text>}
      <Primary label={yes} onPress={onYes} />
      <Text accessibilityRole="button" onPress={onBack} style={{ fontFamily: bold, color: c.accent, textAlign: "center", padding: 12 }}>Go back and change</Text>
    </View>
  );
}
