import { File } from "expo-file-system";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GradeEditor from "../components/GradeEditor";
import { Button, ui } from "../components/ui";
import { Cat, find, Grading, isAttendance, newCat, percent } from "../lib/grades";
import { bold, c, useTheme } from "../lib/theme";
import { useGrading } from "../lib/useBook";

type Item = { id: number; parentId: number; name: string; weight: number; note: string };

export default function Grades() {
  useTheme();
  const { code, id } = useLocalSearchParams<{ code: string; id?: string }>();
  const [g, save] = useGrading(code);
  const [draft, setDraft] = useState<Grading>();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", got: "", total: "" });
  const node = id ? find(g.cats, id) : undefined;
  const list = node ? node.children : g.cats;
  const bottom = useSafeAreaInsets().bottom;
  const leaf = node && !node.children.length ? node : undefined;
  const got = leaf?.scores.reduce((n, x) => n + x.got, 0) ?? 0;
  const out = leaf?.scores.reduce((n, x) => n + x.total, 0) ?? 0;

  async function upload() {
    const pick = await File.pickFileAsync({ mimeTypes: ["application/pdf", "image/*"] });
    if (pick.canceled) return;
    setBusy(true);
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 90000);
    try {
      const res = await fetch("/api/grading", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: await pick.result.base64(), mimeType: pick.result.type || "application/pdf" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const build = (parent: number): Cat[] => (json.items as Item[]).filter((x) => x.parentId === parent)
        .map((x) => ({ ...newCat(x.name), weight: x.weight > 0 ? String(x.weight) : "", note: x.note, children: build(x.id) }));
      setDraft({ pass: json.passing > 0 ? String(json.passing) : "", cats: build(0) });
    } catch (e) {
      Alert.alert("Couldn’t read that", stop.signal.aborted ? "It took over 90 seconds. Check the laptop terminal." : (e as Error).message);
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }

  const scores = (next: Cat["scores"]) => {
    const swap = (cats: Cat[]): Cat[] => cats.map((x) => (x.id === id ? { ...x, scores: next } : { ...x, children: swap(x.children) }));
    save({ ...g, cats: swap(g.cats) });
  };

  if (draft) return <GradeEditor start={draft} onCancel={() => setDraft(undefined)} onSave={(x) => { save(x); setDraft(undefined); }} />;

  const line = { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line };
  const name = { flex: 1, fontFamily: bold, color: c.text };
  const cell = { width: 62, textAlign: "right" as const, color: c.text };
  const field = (k: "name" | "got" | "total", hint: string, width?: number) => (
    <TextInput style={[ui.input, width ? { width, textAlign: "center" } : { flex: 1 }]} value={f[k]} placeholder={hint} placeholderTextColor={c.muted}
      keyboardType={k === "name" ? "default" : "numeric"} onChangeText={(v) => setF((old) => ({ ...old, [k]: v }))} />
  );
  function addScore() {
    const mine = Number(f.got), total = Number(f.total);
    if (!f.got.trim() || !(mine >= 0) || !(total > 0)) return Alert.alert("Enter your score and what it’s out of.");
    scores([...leaf!.scores, { id: `${Date.now()}`, name: f.name.trim() || `Activity ${leaf!.scores.length + 1}`, got: mine, total }]);
    setF({ name: "", got: "", total: "" });
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom + 40, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: node?.name ?? `${code} grades` }} />
      {!leaf && list.length > 0 && (
        <View>
          <View style={line}>
            <Text style={[ui.body, { flex: 1 }]}>Part</Text>
            <Text style={[ui.body, cell]}>Weight</Text>
            <Text style={[ui.body, cell]}>You</Text>
          </View>
          {list.map((x) => (
            <Pressable key={x.id} style={line} onPress={() => isAttendance(x) ? Alert.alert("Attendance isn’t tracked yet.") : router.push({ pathname: "/grades", params: { code, id: x.id } })}>
              <Text style={name}>{x.name} ›</Text>
              <Text style={cell}>{x.weight}%</Text>
              <Text style={[cell, { fontFamily: bold }]}>{percent(x) === null ? "—" : `${percent(x)!.toFixed(1)}%`}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {leaf && (
        <>
          <View style={{ alignItems: "center" }}>
            <Text style={[ui.title, { fontSize: 44 }]}>{out ? `${((got / out) * 100).toFixed(1)}%` : "—"}</Text>
            <Text style={ui.body}>{out ? `${got} out of ${out}` : "No activities yet"} · weight {leaf.weight}%</Text>
          </View>
          <View>
            {leaf.scores.map((x) => (
              <View key={x.id} style={line}>
                <Text style={name}>{x.name}</Text>
                <Text style={ui.body}>{x.got} / {x.total}</Text>
                <Text accessibilityLabel="Remove" style={[ui.body, { paddingHorizontal: 8 }]} onPress={() => Alert.alert("Remove this activity?", x.name, [{ text: "Cancel" }, { text: "Remove", onPress: () => scores(leaf.scores.filter((y) => y.id !== x.id)) }])}>✕</Text>
              </View>
            ))}
          </View>
          <View style={[ui.row, { gap: 10, alignItems: "center" }]}>
            {field("name", `Activity ${leaf.scores.length + 1}`)}
            {field("got", "Score", 56)}
            <Text style={ui.body}>/</Text>
            {field("total", "Total", 56)}
          </View>
          <Button label="+ Add activity" onPress={addScore} />
        </>
      )}
      {!id && (busy ? <ActivityIndicator color={c.accent} /> : g.cats.length ? (
        <Text style={[ui.body, { textAlign: "center" }]} onPress={() => setDraft(g)}>Edit grading system</Text>
      ) : (
        <>
          <Text style={ui.body}>Add your teacher’s grading system to start.</Text>
          <Button label="Upload a photo or PDF" onPress={upload} />
          <Button label="Type it in" onPress={() => setDraft(g)} />
        </>
      ))}
    </ScrollView>
  );
}
