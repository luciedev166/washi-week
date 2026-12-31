import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PhotoGrid from "../components/PhotoGrid";
import Terms from "../components/Terms";
import { Button, Toggle, ui } from "../components/ui";
import { addDocs, fileOf, loadNotes, Note, removeNote } from "../lib/notes";
import { bold, c, useTheme } from "../lib/theme";

export default function Notes() {
  useTheme();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [mode, setMode] = useState(0);
  const bottom = useSafeAreaInsets().bottom;
  const reload = () => { loadNotes().then(setNotes); };
  useFocusEffect(useCallback(reload, []));
  const docs = mode === 1;

  const add = (term: string) => addDocs(code, term)
    .catch((e: Error) => Alert.alert("Couldn’t add that file", e.message)).finally(reload);
  const view = async (x: Note) => {
    try {
      await fileOf(x.id)!.preview({ title: x.name });
    } catch {
      Alert.alert("Couldn’t open that", "You may need an app on this phone that reads this kind of file.");
    }
  };
  const remove = (x: Note) => Alert.alert("Delete this file?", x.name, [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: () => { removeNote(x.id).then(reload); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: `${code} notes` }} />
      <View style={{ alignItems: "center" }}><Toggle options={["Images", "Documents"]} value={mode} onChange={setMode} /></View>
      <Terms count={(term) => notes.filter((x) => x.code === code && x.term === term && x.kind === (docs ? "doc" : "img")).length}>
        {(term) => docs ? (
          <View style={{ gap: 8 }}>
            {notes.filter((x) => x.code === code && x.term === term && x.kind === "doc").map((x) => (
              <View key={x.id} style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: c.line }}>
                <Text style={{ flex: 1, paddingVertical: 10, fontFamily: bold, color: c.text }} onPress={() => view(x)}>{x.name} ›</Text>
                <Text accessibilityLabel="Delete" style={[ui.body, { padding: 10 }]} onPress={() => remove(x)}>✕</Text>
              </View>
            ))}
            <Button label="+ Add PDF, doc or slides" onPress={() => add(term)} />
          </View>
        ) : <PhotoGrid code={code} term={term} parent="" notes={notes} reload={reload} />}
      </Terms>
    </ScrollView>
  );
}
