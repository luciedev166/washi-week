import { File } from "expo-file-system";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AddPlan from "../components/AddPlan";
import Review from "../components/Review";
import { Fab, Sheet, Toggle, ui } from "../components/ui";
import Routines from "../components/Routines";
import WeekGrid, { Block, GUTTER } from "../components/WeekGrid";
import { extractTimetable } from "../lib/extract";
import { ClassEntry, busyTimes, clashFor, DAYS, iso, load, loadList, Routine, save, saveList, Session, sortClasses, Task, toMinutes, weekDates } from "../lib/schedule";
import { bold, c } from "../lib/theme";

export default function Schedule() {
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [draft, setDraft] = useState<ClassEntry[] | null>(null);
  const [busy, setBusy] = useState(false);

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mode, setMode] = useState(0);
  const [week, setWeek] = useState(0);
  const [editing, setEditing] = useState(false);
  const [fix, setFix] = useState<{ task: Task; session: Session }>();
  const [sheet, setSheet] = useState(false);
  const [adding, setAdding] = useState<"study" | "deadline" | null>(null);

  // reload whenever you come back to this tab, so task changes show up
  useFocusEffect(useCallback(() => {
    load().then(setClasses);
    loadList<Routine>("routines").then(setRoutines);
    loadList<Task>("tasks").then(setTasks);
  }, []));

  async function upload() {
    if (busy) return;
    const pick = await File.pickFileAsync({ mimeTypes: ["application/pdf", "image/*"] });
    if (pick.canceled) return;
    const file = pick.result;
    setBusy(true);
    try {
      setDraft(sortClasses(await extractTimetable(file.uri, file.type || "application/pdf")));
    } catch (e) {
      Alert.alert("Couldn't read the timetable", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    await save(draft!);
    setClasses(draft!);
    setDraft(null);
  }

  const dates = weekDates(week);
  const plan = mode === 1;
  const blocks: Block[] = busyTimes(classes, routines).map((b) => ({ ...b, kind: plan ? "quiet" : b.isClass ? "class" : "routine" }));
  if (plan) {
    const dayOf = (date: string) => dates.findIndex((d) => iso(d) === date);
    tasks.forEach((t) => t.sessions.filter((x) => !x.done && !t.done).forEach((x) => {
      const day = dayOf(x.date);
      if (day >= 0) blocks.push({ key: x.id, day, from: toMinutes(x.start), to: toMinutes(x.end), label: t.code || t.title, sub: t.code ? t.title : undefined, kind: "study", clash: !!clashFor(x, classes, routines) });
    }));
    // deadlines are markers at the due time, drawn last so they sit on top
    const used: Block[] = [];
    tasks.filter((t) => !t.done && dayOf(t.due) >= 0).forEach((t) => {
      const day = dayOf(t.due), time = t.dueTime ?? "23:59";
      let from = Math.min(toMinutes(time), 1410);
      while (used.some((u) => u.day === day && Math.abs(u.from - from) < 30)) from += from >= 720 ? -30 : 30;
      used.push({ key: t.id, day, from, to: from + 30, label: t.code || t.title, sub: t.code ? t.title : undefined, kind: "due", detail: `Due ${time}` });
    });
    blocks.push(...used);
  }

  const clashes = tasks.flatMap((task) => (task.done ? [] : task.sessions.filter((x) => clashFor(x, classes, routines)).map((session) => ({ task, session }))));
  const empty = plan ? tasks.length === 0 : classes.length + routines.length === 0;
  // wait for the sheet to close before opening the file picker
  const options = plan ? [
    { label: "Add a deadline", hint: "Something due. Shows in red.", onPress: () => setAdding("deadline") },
    { label: "Add a study block", hint: "Time to work, in a free slot. Shows in yellow.", onPress: () => setAdding("study") },
  ] : [
    { label: "Classes", hint: "Add or edit by hand.", onPress: () => setDraft(sortClasses(classes)) },
    { label: "Upload timetable", hint: "Fill in classes from a PDF or photo.", onPress: () => { setTimeout(upload, 400); } },
    { label: "Everyday", hint: "Sleep, commute, meals, personal time.", onPress: () => setEditing(true) },
  ];

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {draft ? (
        <Review draft={draft} onChange={setDraft} onConfirm={confirm} onCancel={() => setDraft(null)} />
      ) : adding || fix ? (
        <AddPlan fix={fix} study={!!fix || adding === "study"} tasks={tasks} classes={classes} routines={routines}
          onSave={(t) => { setTasks(t); saveList("tasks", t); }} onClose={() => { setAdding(null); setFix(undefined); }} />
      ) : editing ? (
        <Routines classes={classes} routines={routines} onChange={(r) => { setRoutines(r); saveList("routines", r); }} onClose={() => setEditing(false)} />
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week - 1)}>‹</Text>
              <Text style={{ fontFamily: bold, color: c.text }} onPress={() => setWeek(0)}>{dates[0].toDateString().slice(4, 10)}</Text>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week + 1)}>›</Text>
            </View>
            <Toggle options={["Routine", "Plan"]} value={mode} onChange={setMode} />
          </View>
          <View style={{ flexDirection: "row", paddingLeft: GUTTER, paddingBottom: 4 }}>
            {dates.map((d, i) => {
              const today = iso(d) === iso(new Date());
              return (
                <View key={i} style={{ flex: 1, alignItems: "center" }}>
                  <Text style={[ui.body, { fontSize: 10 }]}>{DAYS[i]}</Text>
                  <Text style={{ fontFamily: bold, color: c.text, fontSize: 13, paddingHorizontal: 6, borderRadius: 8, overflow: "hidden", backgroundColor: today ? c.marked : "transparent" }}>{d.getDate()}</Text>
                </View>
              );
            })}
          </View>
          {plan && clashes.length > 0 && (
            <Text style={{ fontFamily: bold, color: "#C0453F", backgroundColor: "#FBE9EC", padding: 10 }} onPress={() => setFix(clashes[0])}>
              {clashes.length} study {clashes.length > 1 ? "blocks clash" : "block clashes"} with your routine · Fix ›
            </Text>
          )}
          <WeekGrid blocks={blocks} />
          {empty && (
            <View pointerEvents="none" style={[ui.card, { position: "absolute", left: 24, right: 24, bottom: 92 }]}>
              <Text style={ui.body}>{plan ? "Tap + to add a deadline or set aside study time." : "Start here: tap + to add your classes and everyday blocks."}</Text>
            </View>
          )}
          <Fab onPress={() => setSheet(true)}>{busy ? <ActivityIndicator color="#fff" /> : undefined}</Fab>
          <Sheet visible={sheet} onClose={() => setSheet(false)} options={options}
            title={plan ? "Plan your work" : "Your routine"}
            note={plan ? "Study blocks fit around your routine. Deadlines can land anywhere." : "These are your fixed blocks. They’re harder to move, so study time works around them."} />
        </>
      )}
    </SafeAreaView>
  );
}
