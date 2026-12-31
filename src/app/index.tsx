import { File } from "expo-file-system";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Review from "../components/Review";
import { ui } from "../components/ui";
import Routines from "../components/Routines";
import WeekGrid, { Block, GUTTER } from "../components/WeekGrid";
import { extractTimetable } from "../lib/extract";
import { ClassEntry, busyTimes, DAYS, iso, load, loadList, Routine, save, saveList, sortClasses, Task, toMinutes, weekDates } from "../lib/schedule";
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
    tasks.forEach((t) => t.sessions.forEach((x) => {
      const day = dayOf(x.date);
      if (day >= 0) blocks.push({ key: x.id, day, from: toMinutes(x.start), to: toMinutes(x.end), label: `${t.done ? "✓ " : ""}${t.title}`, kind: "study" });
    }));
    // deadlines are markers at the due time, drawn last so they sit on top
    const used: Block[] = [];
    tasks.filter((t) => !t.done && dayOf(t.due) >= 0).forEach((t) => {
      const day = dayOf(t.due), time = t.dueTime ?? "23:59";
      let from = Math.min(toMinutes(time), 1410);
      while (used.some((u) => u.day === day && Math.abs(u.from - from) < 30)) from += from >= 720 ? -30 : 30;
      used.push({ key: t.id, day, from, to: from + 30, label: t.title, kind: "due", detail: `Due ${time}` });
    });
    blocks.push(...used);
  }

  function menu() {
    if (plan) return router.navigate("/tasks");
    Alert.alert("Edit my week", undefined, [
      { text: "Upload timetable", onPress: upload },
      { text: "Classes", onPress: () => setDraft(sortClasses(classes)) },
      { text: "Routine", onPress: () => setEditing(true) },
    ], { cancelable: true });
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {draft ? (
        <Review draft={draft} onChange={setDraft} onConfirm={confirm} onCancel={() => setDraft(null)} />
      ) : editing ? (
        <Routines routines={routines} onChange={(r) => { setRoutines(r); saveList("routines", r); }} onClose={() => setEditing(false)} />
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week - 1)}>‹</Text>
              <Text style={{ fontFamily: bold, color: c.text }} onPress={() => setWeek(0)}>{dates[0].toDateString().slice(4, 10)}</Text>
              <Text style={[ui.title, { paddingHorizontal: 8 }]} onPress={() => setWeek(week + 1)}>›</Text>
            </View>
            <View style={{ flexDirection: "row", backgroundColor: c.soft, borderRadius: 20, padding: 3 }}>
              {["Routine", "Plan"].map((m, i) => (
                <Pressable key={m} onPress={() => setMode(i)} style={{ paddingHorizontal: 14, paddingVertical: 5, borderRadius: 17, backgroundColor: mode === i ? c.card : "transparent" }}>
                  <Text style={{ fontFamily: bold, color: c.text, fontSize: 13 }}>{m}</Text>
                </Pressable>
              ))}
            </View>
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
          <WeekGrid blocks={blocks} />
          <Pressable accessibilityRole="button" accessibilityLabel={plan ? "Go to tasks" : "Edit my week"} onPress={menu}
            style={{ position: "absolute", right: 16, bottom: 24, width: 52, height: 52, borderRadius: 26, backgroundColor: c.accent, alignItems: "center", justifyContent: "center" }}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontSize: 28 }}>+</Text>}
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}
