import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Cat, COMMON, Grading, newCat } from "../lib/grades";
import { bold, c } from "../lib/theme";
import { Button, ui } from "./ui";

/** drops rows left completely empty */
const prune = (list: Cat[]): Cat[] => list.map((x) => ({ ...x, children: prune(x.children) }))
  .filter((x) => x.name.trim() || x.weight || x.children.length || x.scores.length);

export default function GradeEditor({ start, onSave, onCancel }: { start: Grading; onSave: (g: Grading) => void; onCancel: () => void }) {
  const [g, setG] = useState({ ...start, cats: prune(start.cats) });
  const [adding, setAdding] = useState(false);
  const bottom = useSafeAreaInsets().bottom;
  const map = (list: Cat[], id: string, fn: (x: Cat) => Cat[]): Cat[] =>
    list.flatMap((x) => (x.id === id ? fn(x) : [{ ...x, children: map(x.children, id, fn) }]));
  const change = (id: string, fn: (x: Cat) => Cat[]) => setG((old) => ({ ...old, cats: map(old.cats, id, fn) }));
  const valid = (list: Cat[]): boolean => list.every((x) => x.name.trim() && Number(x.weight) > 0 && valid(x.children));
  const add = (name: string) => { setG({ ...g, cats: [...g.cats, newCat(name)] }); setAdding(false); };

  const options = (x: Cat) => Alert.alert(x.name || "This part", undefined, [
    { text: "Remove", style: "destructive", onPress: () => change(x.id, () => []) },
    ...(x.scores.length ? [] : [{ text: "Add part inside", onPress: () => change(x.id, (y) => [{ ...y, children: [...y.children, newCat()] }]) }]),
    { text: "Cancel", style: "cancel" },
  ], { cancelable: true });

  const rows = (list: Cat[], depth: number) => list.map((x) => (
    <View key={x.id}>
      <View style={[ui.row, { alignItems: "center", paddingLeft: depth * 18, borderBottomWidth: 1, borderColor: c.line }]}>
        <TextInput style={{ flex: 1, paddingVertical: 8, color: c.text, fontFamily: depth ? undefined : bold }} value={x.name} placeholder="Name" placeholderTextColor={c.muted} onChangeText={(name) => change(x.id, (y) => [{ ...y, name }])} />
        <TextInput style={{ width: 44, textAlign: "right", color: c.text }} value={x.weight} placeholder="0" placeholderTextColor={c.muted} keyboardType="numeric" onChangeText={(weight) => change(x.id, (y) => [{ ...y, weight }])} />
        <Text style={ui.body}>%</Text>
        <Text accessibilityLabel="Options" style={[ui.title, { paddingHorizontal: 10 }]} onPress={() => options(x)}>⋯</Text>
      </View>
      {!!x.note && <Text style={[ui.body, { fontSize: 12, paddingLeft: depth * 18 }]}>Check: {x.note}</Text>}
      {rows(x.children, depth + 1)}
    </View>
  ));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>Check your grading system</Text>
      <View style={ui.card}>
        {rows(g.cats, 0)}
        <Text style={ui.body} onPress={() => setAdding(!adding)}>+ Add part</Text>
        {adding && (
          <View style={[ui.row, { flexWrap: "wrap" }]}>
            {[...COMMON, "Other"].map((n) => <Text key={n} style={[ui.body, ui.chip, { flex: 0, paddingHorizontal: 10 }]} onPress={() => add(n === "Other" ? "" : n)}>{n}</Text>)}
          </View>
        )}
      </View>
      <View style={[ui.row, { alignItems: "center", justifyContent: "space-between" }]}>
        <Text style={ui.body}>Passing (3.0) percentage</Text>
        <TextInput style={[ui.input, { width: 60, textAlign: "right" }]} value={g.pass} placeholder="?" placeholderTextColor={c.muted} keyboardType="numeric" onChangeText={(pass) => setG({ ...g, pass })} />
      </View>
      <Button label="Save" onPress={() => {
        const cats = prune(g.cats);
        if (cats.length && valid(cats)) onSave({ ...g, cats });
        else Alert.alert("Every part needs a name and a percentage.");
      }} />
      <Text style={[ui.body, { textAlign: "center", padding: 8 }]} onPress={onCancel}>Cancel</Text>
    </ScrollView>
  );
}
