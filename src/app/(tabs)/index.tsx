import { File } from "expo-file-system";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AddEvent from "../../components/AddEvent";
import AddPlan from "../../components/AddPlan";
import DayPanel from "../../components/DayPanel";
import MonthView, { ViewButton } from "../../components/MonthView";
import Review from "../../components/Review";
import { Fab, Sheet, Toggle, ui } from "../../components/ui";
import Routines from "../../components/Routines";
import WeekGrid, { Block, GUTTER } from "../../components/WeekGrid";
import { groupEvents, layer } from "../../lib/overlap";
import { getKey, popup } from "../../lib/gemini";
import { extractTimetable } from "../../lib/extract";
import { ClassEntry, afterDue, busyTimes, clashFor, clock, dayName, DAYS, EventItem, eventsOn, freeMinutes, isOverloaded, iso, load, loadList, Routine, save, saveList, Session, sortClasses, span, Task, toMinutes, weekDates } from "../../lib/schedule";
import { bold, c, useTheme } from "../../lib/theme";

export default function Schedule() {
  useTheme();
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [draft, setDraft] = useState<ClassEntry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  // the event being edited, or "new"
  const [eventForm, setEventForm] = useState<EventItem | "new">();
  const [mode, setMode] = useState(0);
  const [week, setWeek] = useState(0);
  const [editing, setEditing] = useState(false);
  const [fix, setFix] = useState<{ task: Task; session?: Session }>();
  const [single, setSingle] = useState<string>();
  const [routine, setRoutine] = useState<Routine>();
  const [sheet, setSheet] = useState(false);
  const [adding, setAdding] = useState<"study" | "deadline" | null>(null);

  const [day, setDay] = useState<string>();
  const [moving, setMoving] = useState<string>();
  const [move, setMove] = useState<{ date: string; late: boolean }>();
  const [notice, setNotice] = useState<string>();

  const [month, setMonth] = useState<Date>();
  const [groupKey, setGroupKey] = useState("");

  // reload whenever you come back to this tab, so task changes show up
  useFocusEffect(useCallback(() => {
    load().then(setClasses);
    loadList<Routine>("routines").then(setRoutines);
    loadList<Task>("tasks").then(setTasks);
    loadList<EventItem>("events").then(setEvents);
  }, []));

  async function upload() {
    if (busy) return;
    if (!(await getKey())) return popup.open();
    const pick = await File.pickFileAsync({ mimeTypes: ["application/pdf", "image/*"] });
    if (pick.canceled) return;
    const file = pick.result;
    setBusy(true);
    try {
      const found = sortClasses(await extractTimetable(file.uri, file.type || "application/pdf"));
      if (!found.length) return Alert.alert("No classes found", "Try a clearer photo or PDF.");
      setSingle(undefined);
      setUploaded(true);
      setDraft(found);
    } catch (e) {
      if ((e as Error).message !== "Cancelled") Alert.alert("Couldn't read the timetable", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    const next = single ? [...classes.filter((e) => e.id !== single), ...draft!] : draft!;
    const write = async () => {
      await save(next);
      setClasses(next);
      closeDraft();
    };
    // an upload replaces the whole list, so ask first if there's something to lose
    if (!uploaded || classes.length === 0) return write();
    Alert.alert("Replace your classes?", "This upload replaces all the classes you have now.", [
      { text: "Cancel", style: "cancel" },
      { text: "Replace", style: "destructive", onPress: write },
    ]);
  }

  const dates = weekDates(week);
  const plan = mode === 1;
  const raw: Block[] = busyTimes(classes, routines).map((b) => {
    const lesson = b.isClass ? classes.find((e) => e.id === b.key) : undefined;
    const where = lesson?.room || (/online/i.test(lesson?.note ?? "") ? "Online" : undefined);
    return { ...b, sub: where, kind: plan ? "quiet" : b.isClass ? "class" : "routine" };
  });
  const dayOf = (date: string) => dates.findIndex((d) => iso(d) === date);
  events.filter((e) => e.start && dayOf(e.date) >= 0).sort((a, b) => toMinutes(a.start) - toMinutes(b.start)).forEach((e) => {
    const day = dayOf(e.date), from = toMinutes(e.start), to = toMinutes(e.end);
    raw.push({ key: `event-${e.id}`, day, from, to, label: e.title, event: true, kind: plan ? "quiet" : "event" });
  });
  if (plan) {
    tasks.forEach((t) => t.sessions.filter((x) => !x.done && !t.done).forEach((x) => {
      const day = dayOf(x.date);
      if (day >= 0) raw.push({ key: x.id, day, from: toMinutes(x.start), to: toMinutes(x.end), label: t.code || t.title, sub: t.code ? t.title : undefined, kind: "study", late: afterDue(t, x.date, x.end) });
    }));
    // deadlines are markers at the due time. Ones under 30 minutes apart share one
    const at = (t: Task) => toMinutes(t.dueTime ?? "23:59");
    const groups: Task[][] = [];
    tasks.filter((t) => !t.done && dayOf(t.due) >= 0).sort((a, b) => a.due.localeCompare(b.due) || at(a) - at(b)).forEach((t) => {
      const last = groups[groups.length - 1];
      if (last && last[0].due === t.due && at(t) - at(last[0]) < 30) last.push(t);
      else groups.push([t]);
    });
    groups.forEach(([t, ...rest]) => {
      const place = { day: dayOf(t.due), from: at(t), to: at(t) + 30, kind: "due" as const };
      raw.push(rest.length
        ? { ...place, key: `due-${t.id}`, label: `${rest.length + 1} due`, opens: t.due }
        : { ...place, key: t.id, label: t.code || t.title, sub: t.code ? t.title : undefined, detail: `Due ${clock(t.dueTime ?? "23:59")}` });
    });
  }

  const today = iso(new Date());
  const blocks = layer(groupEvents(raw), (b) => plan && b.kind !== "due" && iso(dates[b.day]) >= today);
  const group = blocks.find((b) => b.key === groupKey && b.members);
  const rows = group ? [...blocks.filter((b) => !b.members && b.kind !== "due" && b.day === group.day && b.from < group.to && b.to > group.from), ...group.members!].sort((a, b) => a.from - b.from) : [];

  function closeDraft() {
    setDraft(null);
    setSingle(undefined);
    setUploaded(false);
  }
  const putTasks = (t: Task[]) => { setTasks(t); saveList("tasks", t); };
  const putRoutines = (r: Routine[]) => { setRoutines(r); saveList("routines", r); };
  const putEvents = (e: EventItem[]) => { setEvents(e); saveList("events", e); };

  function tapBlock(b: Block) {
    // a shared deadline box opens its day, where each one is listed with its time
    if (b.opens) return setDay(b.opens);
    if (b.members) return setGroupKey(b.key);
    const event = events.find((e) => `event-${e.id}` === b.key);
    const title = event ? event.title : b.sub ? `${b.label}: ${b.sub}` : b.label;
    const hm = (m: number) => clock(`${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, "0")}`);
    const info = b.detail ?? `${hm(b.from)} – ${hm(b.to)}`;
    const ask = (edit: () => void, remove: () => void) => Alert.alert(title, info,
      [{ text: "Remove", style: "destructive", onPress: remove }, { text: "Cancel", style: "cancel" }, { text: "Edit", onPress: edit }], { cancelable: true });

    if (b.kind === "due") {
      const task = tasks.find((t) => t.id === b.key)!;
      return ask(() => setFix({ task }), () => Alert.alert("Remove deadline?", "Its study blocks go too.",
        [{ text: "Cancel" }, { text: "Remove", style: "destructive", onPress: () => putTasks(tasks.filter((t) => t.id !== task.id)) }]));
    }
    if (b.kind === "study") {
      const task = tasks.find((t) => t.sessions.some((x) => x.id === b.key))!;
      return ask(() => setFix({ task, session: task.sessions.find((x) => x.id === b.key) }),
        () => putTasks(tasks.map((t) => (t.id === task.id ? { ...t, sessions: t.sessions.filter((x) => x.id !== b.key) } : t)).filter((t) => t.due || t.sessions.length)));
    }
    if (event) return ask(() => setEventForm(event), () => Alert.alert(`Remove ${event.title}?`, undefined,
      [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => putEvents(events.filter((e) => e.id !== event.id)) }], { cancelable: true }));
    const lesson = classes.find((e) => e.id === b.key);
    if (lesson) return ask(() => { setSingle(lesson.id); setDraft([lesson]); }, () => {
      const next = classes.filter((e) => e.id !== lesson.id);
      setClasses(next);
      save(next);
    });
    const r = routines.find((x) => b.key.startsWith(`${x.id}-`))!;
    const day = Number(b.key.slice(r.id.length + 1).split("-")[0]);
    ask(() => { setRoutine(r); setEditing(true); }, () => Alert.alert(`Remove ${r.title}?`, undefined, r.days.length === 1 ? [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => putRoutines(routines.filter((x) => x.id !== r.id)) },
    ] : [
      { text: "Cancel", style: "cancel" },
      { text: `Only ${DAYS[day]}`, onPress: () => putRoutines(routines.map((x) => (x.id === r.id ? { ...x, days: x.days.filter((d) => d !== day) } : x)).filter((x) => x.days.length)) },
      { text: "Every day", style: "destructive", onPress: () => putRoutines(routines.filter((x) => x.id !== r.id)) },
    ], { cancelable: true }));
  }

  const clashes = tasks.flatMap((task) => (task.done ? [] : task.sessions.filter((x) => clashFor(x, classes, routines, events)).map((session) => ({ task, session }))));
  const red = blocks.filter((b) => b.clash);
  // this week's red blocks, plus study clashes in other weeks
  const toFix = red.length + clashes.filter((x) => dayOf(x.session.date) < 0).length;
  const empty = plan ? tasks.length === 0 : classes.length + routines.length === 0;
  // wait for the sheet to close before opening the file picker
  const options = plan ? [
    { label: "Add a deadline", hint: "Something due. Shows in red.", onPress: () => setAdding("deadline") },
    { label: "Add a study block", hint: "Time to work, in a free slot. Shows in yellow.", onPress: () => setAdding("study") },
  ] : [
    { label: "Classes", hint: "Add or edit by hand.", onPress: () => setDraft(sortClasses(classes)) },
    { label: "Upload timetable", hint: "Fill in classes from a PDF or photo.", onPress: () => { setTimeout(upload, 400); } },
    { label: "Everyday", hint: "Sleep, commute, meals, personal time.", onPress: () => setEditing(true) },
    { label: "Add an event", hint: "Birthday, exam, anything on one date.", onPress: () => setEventForm("new") },
  ];

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1, backgroundColor: c.paper }}>
      {draft ? (
        <Review draft={draft} added={uploaded ? [] : draft.filter((e) => !classes.some((x) => x.id === e.id))} others={single ? classes.filter((e) => e.id !== single) : []} routines={routines} onChange={setDraft} onConfirm={confirm} onCancel={closeDraft} />
      ) : adding || fix ? (
        <AddPlan fix={fix} study={fix ? !!fix.session : adding === "study"} tasks={tasks} classes={classes} routines={routines} events={events}
          move={move} onKeep={() => { setMoving(undefined); setMove(undefined); setFix(undefined); }}
          onSave={(t) => {
            const x = t.flatMap((task) => task.sessions).find((s) => s.id === moving);
            if (x) { setNotice(`Moved to ${dayName(x.date)}, ${clock(x.start)}`); setMoving(undefined); }
            setTasks(t); saveList("tasks", t);
          }}
          onClose={() => { setAdding(null); setFix(undefined); setMove(undefined); }} />
      ) : editing ? (
        <Routines initial={routine} classes={classes} routines={routines} onChange={(r) => { setRoutines(r); saveList("routines", r); }} onClose={() => { setEditing(false); setRoutine(undefined); }} />
      ) : eventForm ? (
        <AddEvent event={eventForm === "new" ? undefined : eventForm} classes={classes} routines={routines} tasks={tasks} events={events} onClose={() => setEventForm(undefined)}
          onSave={(list) => {
            putEvents([...events.filter((x) => !list.some((e) => e.id === x.id)), ...list]);
            // it may be in another week, so show a new one in its month
            if (eventForm === "new") setMonth(new Date(`${list[0].date}T12:00`));
          }}
          onRemove={(id) => putEvents(events.filter((x) => x.id !== id))} />
      ) : day ? (
        <DayPanel date={day} classes={classes} routines={routines} tasks={tasks} events={events} onEvent={setEventForm} moving={moving} notice={notice}
          onClose={() => { setDay(undefined); setNotice(undefined); }}
          onDeadline={(task) => { setMoving(undefined); setFix({ task }); }}
          onMoving={(id) => { setNotice(undefined); setMoving(id); }}
          onMove={(task, session, date, late) => { setMove({ date, late }); setFix({ task, session }); }} />
      ) : month ? (
        <MonthView month={month} classes={classes} routines={routines} tasks={tasks} events={events}
          onMonth={setMonth} onWeek={() => setMonth(undefined)} onDay={setDay} />
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week - 1)}>‹</Text>
              <Text style={{ fontFamily: bold, color: c.text }} onPress={() => setWeek(0)}>{dates[0].toDateString().slice(4, 10)}</Text>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week + 1)}>›</Text>
              <ViewButton onPress={() => setMonth(week ? dates[3] : new Date())} />
            </View>
            <Toggle options={["Routine", "Plan"]} value={mode} onChange={setMode} />
          </View>
          <View style={{ flexDirection: "row", paddingLeft: GUTTER, paddingBottom: 4 }}>
            {dates.map((d, i) => {
              const today = iso(d) === iso(new Date());
              const allDay = eventsOn(iso(d), events).filter((e) => !e.start);
              return (
                <Pressable key={i} accessibilityRole="button" style={{ flex: 1, alignItems: "center" }} onPress={() => setDay(iso(d))}>
                  <Text style={[ui.body, { fontSize: 10 }]}>{DAYS[i]}</Text>
                  <Text style={{ fontFamily: bold, color: c.text, fontSize: 13, paddingHorizontal: 6, borderRadius: 8, overflow: "hidden", backgroundColor: today ? c.marked : "transparent" }}>{d.getDate()}</Text>
                  {iso(d) >= iso(new Date()) && isOverloaded(freeMinutes(iso(d), classes, routines, tasks, events)) && (
                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: bold, color: c.danger, fontSize: 8 }}>Overloaded</Text>
                  )}
                  {/* one line only, so the grid isn't pushed down much: the first name, then how many more */}
                  {allDay.length > 0 && (
                    <View style={{ alignSelf: "stretch", flexDirection: "row", justifyContent: "center", marginHorizontal: 1, marginTop: 2, paddingHorizontal: 2, borderRadius: 4, backgroundColor: plan ? c.quiet : c.event }}>
                      <Text numberOfLines={1} ellipsizeMode="clip" style={[ui.body, { flexShrink: 1, fontSize: 9, color: plan ? c.muted : c.text }]}>{allDay[0].title}</Text>
                      {allDay.length > 1 && <Text style={[ui.head, { fontSize: 9, marginLeft: 2, color: plan ? c.muted : c.text }]}>+{allDay.length - 1}</Text>}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          {plan && toFix > 0 && (
            <Text style={{ fontFamily: bold, color: c.danger, backgroundColor: c.pink, padding: 10 }} onPress={() => (clashes.length ? setFix(clashes[0]) : tapBlock(red[0]))}>
              {toFix} {toFix > 1 ? "overlaps" : "overlap"} to fix · Fix ›
            </Text>
          )}
          <WeekGrid blocks={blocks} onPress={tapBlock} />
          {group && (
            <View style={{ maxHeight: 180, padding: 12, borderTopWidth: 1, borderColor: c.line }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={ui.head}>{DAYS[group.day]}, {group.label}</Text>
                <Text accessibilityRole="button" style={{ fontFamily: bold, color: c.accent }} onPress={() => setGroupKey("")}>Close</Text>
              </View>
              <ScrollView>
                {rows.map((r) => (
                  <Pressable key={r.key} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 4 }} onPress={() => tapBlock(r)}>
                    <Text numberOfLines={1} style={[ui.body, { flex: 1 }]}>{r.label}{classes.some((e) => e.id === r.key) ? " (class)" : ""}</Text>
                    <Text style={ui.body}>{span(r.from, r.to)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          {empty && (
            <View pointerEvents="none" style={[ui.card, { position: "absolute", left: 24, right: 24, bottom: 92 }]}>
              <Text style={ui.body}>{plan ? "Tap + to add a deadline or set aside study time." : "Start here: tap + to add your classes and everyday blocks."}</Text>
            </View>
          )}
          <Fab onPress={() => setSheet(true)}>{busy ? <ActivityIndicator color={c.onAccent} /> : undefined}</Fab>
          <Sheet visible={sheet} onClose={() => setSheet(false)} options={options}
            title={plan ? "Plan your work" : "Your routine"}
            note={plan ? "Study blocks fit around your routine. Deadlines can land anywhere." : "These are your fixed blocks. They’re harder to move, so study time works around them."} />
        </>
      )}
    </SafeAreaView>
  );
}
