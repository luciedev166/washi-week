import { File } from "expo-file-system";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Review from "../components/Review";
import { Button, ui } from "../components/ui";
import WeekGrid from "../components/WeekGrid";
import { extractTimetable } from "../lib/extract";
import { ClassEntry, load, save, sortClasses } from "../lib/schedule";
import { c } from "../lib/theme";

export default function Schedule() {
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [draft, setDraft] = useState<ClassEntry[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load().then(setClasses);
  }, []);

  async function upload() {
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

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      {draft ? (
        <Review draft={draft} onChange={setDraft} onConfirm={confirm} onCancel={() => setDraft(null)} />
      ) : (
        <>
          <View style={{ padding: 16, gap: 8 }}>
            <Text style={ui.title}>Weekly schedule</Text>
            {busy ? <ActivityIndicator color={c.accent} /> : (
              <>
                <Button label={classes.length ? "Replace from a PDF or image" : "Add timetable (PDF or image)"} onPress={upload} />
                <Button label={classes.length ? "Edit classes" : "Add classes by hand"} onPress={() => setDraft(sortClasses(classes))} />
              </>
            )}
          </View>
          <WeekGrid entries={classes} />
        </>
      )}
    </SafeAreaView>
  );
}
