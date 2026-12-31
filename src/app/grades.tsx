import { File } from "expo-file-system";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import GradeEditor from "../components/GradeEditor";
import { Button, ui } from "../components/ui";
import { Cat, find, Grading, isAttendance, newCat, percent } from "../lib/grades";
import { c } from "../lib/theme";
import { useGrading } from "../lib/useBook";

type Item = { id: number; parentId: number; name: string; weight: number; note: string };

export default function Grades() {
  const { code, id } = useLocalSearchParams<{ code: string; id?: string }>();
  const [g, save] = useGrading(code);
  const [draft, setDraft] = useState<Grading>();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", got: "", total: "" });
  const node = id ? find(g.cats, id) : undefined;
  const list = node ? node.children : g.cats;

  async function upload() {
    const pick = await File.pickFileAsync({ mimeTypes: ["application/pdf", "image/*"] });
    if (pick.canceled) return;
    setBusy(true);
    try {
      const res = await fetch("/api/grading", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: await pick.result.base64(), mimeType: pick.result.type || "application/pdf" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const build = (parent: number): Cat[] => (json.items as Item[]).filter((x) => x.parentId === parent)
        .map((x) => ({ ...newCat(x.name), weight: x.weight > 0 ? String(x.weight) : "", note: x.note, children: build(x.id) }));
      setDraft({ pass: json.passing > 0 ? String(json.passing) : "", cats: build(0) });
    } catch (e) {
      Alert.alert("Couldn’t read that", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const scores = (next: Cat["scores"]) => {
    const swap = (cats: Cat[]): Cat[] => cats.map((x) => (x.id === id ? { ...x, scores: next } : { ...x, children: swap(x.children) }));
    save({ ...g, cats: swap(g.cats) });
  };

  if (draft) return <GradeEditor start={draft} onCancel={() => setDraft(undefined)} onSave={(x) => { save(x); setDraft(undefined); }} />;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: node?.name ?? `${code} grades` }} />
      {list.map((x) => (
        <Pressable key={x.id} style={ui.card} onPress={() => isAttendance(x) ? Alert.alert("Attendance isn’t tracked yet.") : router.push({ pathname: "/grades", params: { code, id: x.id } })}>
          <Text style={ui.title}>{x.name} · {x.weight}%</Text>
          <Text style={ui.body}>{isAttendance(x) ? "Not tracked yet" : percent(x) === null ? "No scores yet" : `You: ${percent(x)!.toFixed(1)}%`}</Text>
        </Pressable>
      ))}
      {node && !node.children.length && (
        <>
          {node.scores.map((x) => (
            <Text key={x.id} style={[ui.card, ui.body]} onPress={() => Alert.alert("Remove this score?", x.name, [{ text: "Cancel" }, { text: "Remove", onPress: () => scores(node.scores.filter((y) => y.id !== x.id)) }])}>
              {x.name}: {x.got} / {x.total}
            </Text>
          ))}
          <View style={ui.card}>
            {(["name", "got", "total"] as const).map((k) => (
              <TextInput key={k} style={ui.input} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} keyboardType={k === "name" ? "default" : "numeric"}
                placeholder={{ name: "Quiz 1", got: "Your score", total: "Out of" }[k]} placeholderTextColor={c.muted} />
            ))}
            <Button label="Add score" onPress={() => {
              const got = Number(f.got), total = Number(f.total);
              if (!f.got.trim() || !(got >= 0) || !(total > 0)) return Alert.alert("Enter your score and what it’s out of.");
              scores([...node.scores, { id: `${Date.now()}`, name: f.name.trim() || `Score ${node.scores.length + 1}`, got, total }]);
              setF({ name: "", got: "", total: "" });
            }} />
          </View>
        </>
      )}
      {!id && (busy ? <ActivityIndicator color={c.accent} /> : g.cats.length ? (
        <Button label="Edit grading system" onPress={() => setDraft(g)} />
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
