import * as DocumentPicker from "expo-document-picker";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Review from "../components/Review";
import { Button, ui } from "../components/ui";
import WeekGrid from "../components/WeekGrid";
import { extractTimetable } from "../lib/extract";
import { ClassEntry, load, save } from "../lib/schedule";
import { c } from "../lib/theme";

export default function Schedule() {
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [draft, setDraft] = useState<ClassEntry[] | null>(null);
  const [key, setKey] = useState("");
  const [hasKey, setHasKey] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load().then(setClasses);
    SecureStore.getItemAsync("geminiKey").then((k) => { if (k) { setKey(k); setHasKey(true); } });
  }, []);

  async function upload() {
    const pick = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
    if (pick.canceled) return;
    const file = pick.assets[0];
    setBusy(true);
    try {
      setDraft(await extractTimetable(file.uri, file.mimeType ?? "application/pdf", key));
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

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      {draft ? (
        <Review draft={draft} onChange={setDraft} onConfirm={confirm} onCancel={() => setDraft(null)} />
      ) : (
        <>
          <View style={{ padding: 16, gap: 8 }}>
            <Text style={ui.title}>Weekly schedule</Text>
            {!hasKey ? (
              <>
                <TextInput style={ui.input} value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" placeholder="Paste your Gemini API key" placeholderTextColor={c.muted} />
                <Button label="Save key" onPress={async () => { if (!key.trim()) return; await SecureStore.setItemAsync("geminiKey", key.trim()); setKey(key.trim()); setHasKey(true); }} />
              </>
            ) : busy ? <ActivityIndicator color={c.accent} /> : (
              <>
                <Button label={classes.length ? "Replace from a PDF or image" : "Add timetable (PDF or image)"} onPress={upload} />
                {classes.length > 0 && <Button label="Edit classes" onPress={() => setDraft(classes)} />}
                <Text style={ui.body} onPress={() => setHasKey(false)}>Change API key</Text>
              </>
            )}
          </View>
          <WeekGrid entries={classes} />
        </>
      )}
    </SafeAreaView>
  );
}
