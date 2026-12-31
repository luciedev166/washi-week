import { useState } from "react";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { Cat, COMMON, Grading, newCat } from "../lib/grades";
import { c } from "../lib/theme";
import { Button, ui } from "./ui";

export default function GradeEditor({ start, onSave, onCancel }: { start: Grading; onSave: (g: Grading) => void; onCancel: () => void }) {
  const [g, setG] = useState(start);
  const map = (list: Cat[], id: string, fn: (x: Cat) => Cat[]): Cat[] =>
    list.flatMap((x) => (x.id === id ? fn(x) : [{ ...x, children: map(x.children, id, fn) }]));
  const change = (id: string, fn: (x: Cat) => Cat[]) => setG((old) => ({ ...old, cats: map(old.cats, id, fn) }));
  const valid = (list: Cat[]): boolean => list.every((x) => x.name.trim() && Number(x.weight) > 0 && valid(x.children));
  const total = (list: Cat[]) => list.reduce((n, x) => n + (Number(x.weight) || 0), 0);

  const rows = (list: Cat[], depth: number) => list.map((x) => (
    <View key={x.id} style={{ marginLeft: depth * 16, gap: 8 }}>
      <View style={ui.card}>
        <View style={ui.row}>
          <TextInput style={[ui.input, { flex: 3 }]} value={x.name} placeholder="Name" placeholderTextColor={c.muted} onChangeText={(name) => change(x.id, (y) => [{ ...y, name }])} />
          <TextInput style={[ui.input, { flex: 1 }]} value={x.weight} placeholder="%" placeholderTextColor={c.muted} keyboardType="numeric" onChangeText={(weight) => change(x.id, (y) => [{ ...y, weight }])} />
        </View>
        {!!x.note && <Text style={ui.body}>Please check: {x.note}</Text>}
        <View style={[ui.row, { justifyContent: "space-between" }]}>
          {x.scores.length === 0 ? <Text style={ui.body} onPress={() => change(x.id, (y) => [{ ...y, children: [...y.children, newCat()] }])}>+ part inside</Text> : <View />}
          <Text style={ui.body} onPress={() => Alert.alert("Remove this?", "Its parts and scores go too.", [{ text: "Cancel" }, { text: "Remove", onPress: () => change(x.id, () => []) }])}>Remove</Text>
        </View>
      </View>
      {rows(x.children, depth + 1)}
    </View>
  ));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.title}>Check your grading system</Text>
      {rows(g.cats, 0)}
      {g.cats.length > 0 && total(g.cats) !== 100 && <Text style={ui.body}>Heads up: the main weights add up to {total(g.cats)}%, not 100%.</Text>}
      <View style={[ui.row, { flexWrap: "wrap" }]}>
        {COMMON.map((n) => <Text key={n} style={[ui.body, ui.chip, { flex: 0, paddingHorizontal: 10 }]} onPress={() => setG({ ...g, cats: [...g.cats, newCat(n)] })}>+ {n}</Text>)}
      </View>
      <Button label="+ Something else" onPress={() => setG({ ...g, cats: [...g.cats, newCat()] })} />
      <Text style={ui.body}>What percentage counts as passing (3.0)?</Text>
      <TextInput style={ui.input} value={g.pass} placeholder="Ask your teacher or check the syllabus" placeholderTextColor={c.muted} keyboardType="numeric" onChangeText={(pass) => setG({ ...g, pass })} />
      <Button label="Save" onPress={() => (valid(g.cats) && g.cats.length ? onSave(g) : Alert.alert("Every part needs a name and a percentage."))} />
      <Button label="Cancel" onPress={onCancel} />
    </ScrollView>
  );
}
