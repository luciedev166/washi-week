import { Pressable, ScrollView, Text, View } from "react-native";
import { afterDue, blocker, busyTimes, ClassEntry, clock, dayName, EventItem, eventsOn, freeMinutes, hhmm, isOverloaded, iso, lateBy, Routine, Session, Task, takenOn, toMinutes } from "../lib/schedule";
import { c } from "../lib/theme";
import { Link, ui } from "./ui";

type Props = {
  date: string; classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[]; moving?: string; notice?: string;
  onClose: () => void; onDeadline: (t: Task) => void; onEvent: (e: EventItem) => void;
  onMoving: (id?: string) => void; onMove: (task: Task, session: Session, date: string, late: boolean) => void;
};

const freeText = (m: number) => `${[Math.floor(m / 60) && `${Math.floor(m / 60)} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ") || "No time"} free`;

export default function DayPanel({ date, classes, routines, tasks, events, moving, notice, onClose, onDeadline, onEvent, onMoving, onMove }: Props) {
  const today = iso(new Date());
  const card = (key: string, color: string, time: string, name: string, note: string, press?: () => void, move?: () => void) => (
    <Pressable key={key} onPress={press} disabled={!press} style={[ui.card, { backgroundColor: color, flexDirection: "row", alignItems: "center", padding: 8, minHeight: 62 }]}>
      <Text style={[ui.body, { width: 66, fontSize: 11 }]}>{time}</Text>
      <View style={{ flex: 1 }}><Text style={ui.head}>{name}</Text><Text style={[ui.body, { fontSize: 11 }]}>{note}</Text></View>
      {move && <Pressable accessibilityRole="button" style={[ui.chip, { flex: 0, paddingHorizontal: 12, paddingVertical: 10 }]} onPress={move}><Text style={ui.head}>Move</Text></Pressable>}
    </Pressable>
  );

  const task = tasks.find((t) => t.sessions.some((x) => x.id === moving));
  const session = task?.sessions.find((x) => x.id === moving);
  if (task && session) {
    const missed = !!lateBy(task);
    const days = missed ? [] : Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); })
      .filter((d) => !task.due || d <= task.due);
    return (
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <Text style={ui.title}>Move “{task.title}”</Text>
        <Text style={ui.body}>{clock(session.start)} – {clock(session.end)}{task.due ? ` · due ${dayName(task.due)}, ${clock(task.dueTime ?? "23:59")}` : ""}</Text>
        {missed && <>
          <Text style={[ui.body, { color: c.danger }]}>This deadline was missed.</Text>
          <Link label="Reschedule the deadline" onPress={() => onDeadline(task)} />
        </>}
        {days.map((d) => {
          const why = blocker(d, session.start, session.end, takenOn(d, classes, routines, tasks, events, session.id), task);
          const here = d === session.date;
          return card(d, here ? c.study : why ? c.quiet : c.class, dayName(d), freeText(freeMinutes(d, classes, routines, tasks, events)), here ? "Current day · change the time" : `${clock(session.start)} ${why ?? "is open"}`, () => onMove(task, session, d, false));
        })}
        {!!task.due && <Link label={missed ? "Plan it late" : "Can’t fit it before the deadline?"} onPress={() => onMove(task, session, task.due > today ? task.due : today, true)} />}
        <Link label="Back" onPress={() => onMoving()} />
      </ScrollView>
    );
  }

  const day = (new Date(`${date}T12:00`).getDay() + 6) % 7;
  const time = (from: number, to: number) => `${clock(hhmm(from))}\n${clock(hhmm(to))}`;
  const rows = [
    ...busyTimes(classes, routines).filter((b) => b.day === day).map((b) => (
      // view only: these repeat weekly, so they are edited from the week view
      { at: b.from, view: card(b.key, b.isClass ? c.class : c.routine, time(b.from, b.to), b.label, "Repeats weekly") }
    )),
    ...tasks.flatMap((t) => t.sessions.filter((x) => x.date === date && !x.done && !t.done).map((x) => ({
      at: toMinutes(x.start),
      view: card(x.id, c.study, time(toMinutes(x.start), toMinutes(x.end)), `Plan: ${t.title}`,
        afterDue(t, x.date, x.end) ? "After deadline" : t.due ? `Due ${dayName(t.due)}` : t.code,
        undefined, date < today ? undefined : () => onMoving(x.id)),
    }))),
    ...tasks.filter((t) => !t.done && t.due === date).map((t) => ({
      at: toMinutes(t.dueTime ?? "23:59"),
      view: card(t.id, c.pink, clock(t.dueTime ?? "23:59"), `Deadline: ${t.title}`, "Due this day", () => onDeadline(t), () => onDeadline(t)),
    })),
    ...eventsOn(date, events).map((e) => ({
      // all-day events go at the bottom
      at: e.start ? toMinutes(e.start) : 1441,
      view: card(e.id, c.event, e.start ? time(toMinutes(e.start), toMinutes(e.end)) : "All day", e.title, e.builtIn ?? "Event",
        e.builtIn ? undefined : () => onEvent(e), e.builtIn ? undefined : () => onEvent(e)),
    })),
  ].sort((a, b) => a.at - b.at);
  const free = freeMinutes(date, classes, routines, tasks, events);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
      <Text style={ui.title}>{dayName(date)}</Text>
      <Text style={[ui.head, isOverloaded(free) && { color: c.danger }]}>{freeText(free)}{isOverloaded(free) ? " · Overloaded" : ""}</Text>
      {!!notice && <Text style={[ui.box, ui.head]}>{notice}</Text>}
      {rows.length ? rows.map((r) => r.view) : <Text style={ui.body}>Nothing on this day.</Text>}
      <Link label="Back" onPress={onClose} />
    </ScrollView>
  );
}
