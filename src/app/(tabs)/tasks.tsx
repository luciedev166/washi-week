import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AddPlan from "../../components/AddPlan";
import { Fab, Toggle, ui } from "../../components/ui";
import { clashFor, ClassEntry, clock, EventItem, iso, lateBy, load, loadList, Routine, saveList, Session, Task } from "../../lib/schedule";
import { bold, c, useTheme } from "../../lib/theme";

export default function Tasks() {
  useTheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [mode, setMode] = useState(0);
  const [adding, setAdding] = useState(false);
  const [fix, setFix] = useState<{ task: Task; session?: Session }>();
  const [closed, setClosed] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    loadList<Task>("tasks").then(setTasks);
    load().then(setClasses);
    loadList<Routine>("routines").then(setRoutines);
    loadList<EventItem>("events").then(setEvents);
  }, []));
  const put = (next: Task[]) => { setTasks(next); saveList("tasks", next); };
  const study = mode === 1, finished = mode === 2;
  const clear = (subject?: string) => Alert.alert(`Clear finished${subject ? ` in ${subject}` : ""}?`, "This deletes them for good.", [
    { text: "Cancel" },
    { text: "Clear", style: "destructive", onPress: () => {
      const hit = (t: Task) => !subject || (t.code || "Other") === subject;
      put(tasks.filter((t) => !(t.done && hit(t)))
        .map((t) => (hit(t) ? { ...t, sessions: t.sessions.filter((x) => !x.done) } : t))
        .filter((t) => t.due || t.sessions.length));
    } },
  ]);

  const blockRows = tasks.flatMap((t) => t.sessions.map((x) => ({
        key: x.id, late: undefined as string | undefined, clash: t.done ? undefined : clashFor(x, classes, routines, events), fix: () => setFix({ task: t, session: x }), code: t.code, title: t.title, when: `${x.date} · ${clock(x.start)}–${clock(x.end)}`, sort: x.date + x.start.trim().padStart(5, "0"), done: !!x.done || t.done,
        toggle: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, done: false, sessions: u.sessions.map((y) => y.id === x.id ? { ...y, done: !(x.done || t.done) } : y) })),
        remove: () => put(tasks.map((u) => u.id !== t.id ? u : { ...u, sessions: u.sessions.filter((y) => y.id !== x.id) }).filter((u) => u.due || u.sessions.length)),
      })));
  // start the edit screen on a day that's still ahead: today if the due time hasn't come yet, else tomorrow
  const reschedule = (t: Task) => {
    const day = new Date();
    if (lateBy({ ...t, done: false, due: iso(day) })) day.setDate(day.getDate() + 1);
    setFix({ task: { ...t, due: iso(day) } });
  };
  const dueRows = tasks.filter((t) => t.due).map((t) => {
    const late = lateBy(t);
    const at = `${t.due} ${clock(t.dueTime ?? "23:59")}`, due = `Due ${at}`;
    const finish = () => put(tasks.map((u) => u.id === t.id ? { ...u, done: !u.done } : u));
    return {
      key: t.id, late, clash: undefined as string | undefined, fix: () => {}, code: t.code, title: t.title, when: late && t.code ? `${t.code} · ${due}` : due, sort: t.due + (t.dueTime ?? "23:59").trim().padStart(5, "0"), done: t.done,
      // a missed deadline asks what happened instead of ticking straight away
      toggle: !late ? finish : () => Alert.alert(t.title, `Was due ${at}\n${late}`,
        [{ text: "Cancel", style: "cancel" }, { text: "Reschedule", onPress: () => reschedule(t) }, { text: "Done", onPress: finish }], { cancelable: true }),
      remove: () => put(tasks.filter((u) => u.id !== t.id)),
    };
  });
  const rows = finished
    ? [...dueRows.map((r) => ({ ...r, when: `Deadline · ${r.when}` })), ...blockRows.map((r) => ({ ...r, when: `Study · ${r.when}` }))].filter((r) => r.done)
    : (study ? blockRows : dueRows).filter((r) => !r.done);
  rows.sort((a, b) => a.sort.localeCompare(b.sort));
  // missed deadlines get their own group on top, oldest first
  const missed = mode === 0 ? rows.filter((r) => r.late) : [];
  const onTime = rows.filter((r) => !missed.includes(r));
  const subjects = [...new Set(onTime.map((r) => r.code || "Other"))].sort();
  const flip = (k: string) => setClosed(closed.includes(k) ? closed.filter((x) => x !== k) : [...closed, k]);

  const card = (r: (typeof rows)[number]) => (
    <Pressable key={r.key} style={[ui.card, { flexDirection: "row", alignItems: "center" }, !!(r.clash || r.late) && { borderColor: c.danger, backgroundColor: c.pink }]} onPress={r.toggle}
      onLongPress={() => Alert.alert("Delete this?", r.title, [{ text: "Cancel" }, { text: "Delete", style: "destructive", onPress: r.remove }])}>
      <Text style={{ fontSize: 22, color: c.accent }}>{r.done ? "☑" : "☐"}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: bold, color: r.done ? c.muted : c.text, textDecorationLine: r.done ? "line-through" : "none" }}>{r.title}</Text>
        <Text style={ui.body}>{r.when}</Text>
        {!!r.late && <Text style={{ fontFamily: bold, color: c.danger }}>{r.late}</Text>}
        {!!r.clash && <Text style={{ fontFamily: bold, color: c.danger }} onPress={r.fix}>Clashes with {r.clash} · Fix conflict ›</Text>}
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {adding || fix ? (
        <AddPlan fix={fix} study={study} tasks={tasks} classes={classes} routines={routines} events={events} onSave={put} onClose={() => { setAdding(false); setFix(undefined); }} />
      ) : (
        <>
          <View style={{ alignItems: "center", padding: 8 }}><Toggle options={["Deadlines", "Study", "Finished"]} value={mode} onChange={setMode} /></View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 8 }}>
            {rows.length === 0 && <Text style={ui.body}>{finished ? "Nothing finished yet." : study ? "No study blocks yet. Tap + to set aside time." : "No deadlines yet. Tap + to add one."}</Text>}
            {missed.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={[ui.title, { fontSize: 17, color: c.danger }]} onPress={() => flip("__missed")}>
                  {closed.includes("__missed") ? "▸" : "▾"} Missed ({missed.length})
                </Text>
                {!closed.includes("__missed") && missed.map(card)}
              </View>
            )}
            {subjects.map((s) => (
              <View key={s} style={{ gap: 8 }}>
                <View style={[ui.row, { justifyContent: "space-between", alignItems: "center" }]}>
                <Text style={[ui.title, { fontSize: 17, flex: 1 }]} onPress={() => flip(s)}>
                  {closed.includes(s) ? "▸" : "▾"} {s}
                </Text>
                {finished && <Text style={ui.body} onPress={() => clear(s)}>Clear</Text>}
                </View>
                {!closed.includes(s) && onTime.filter((r) => (r.code || "Other") === s).map(card)}
              </View>
            ))}
            {rows.length > 0 && <Text style={ui.body}>{finished ? "Tap to bring back." : "Tap to finish. Hold to delete."}</Text>}
            {finished && rows.length > 0 && <Text style={[ui.body, { textAlign: "center", padding: 12, color: c.danger }]} onPress={() => clear()}>Clear all</Text>}
          </ScrollView>
          {!finished && <Fab onPress={() => setAdding(true)} />}
        </>
      )}
    </SafeAreaView>
  );
}
