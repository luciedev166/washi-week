import { useTheme } from "../lib/theme";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PhotoGrid from "../components/PhotoGrid";
import { loadNotes, Note } from "../lib/notes";

export default function Folder() {
  useTheme();
  const { code, term, parent, name } = useLocalSearchParams<{ code: string; term: string; parent: string; name: string }>();
  const [notes, setNotes] = useState<Note[]>([]);
  const bottom = useSafeAreaInsets().bottom;
  const reload = () => { loadNotes().then(setNotes); };
  useFocusEffect(useCallback(reload, []));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: name }} />
      <PhotoGrid code={code} term={term} parent={parent} notes={notes} reload={reload} />
    </ScrollView>
  );
}
