import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Linking, Modal, ScrollView, Text, TextInput, View } from "react-native";
import { getKey, popup, removeKey, saveKey, skip, wasSkipped } from "../lib/gemini";
import { bold, c, useTheme } from "../lib/theme";
import { Box, Link, Primary, ui } from "./ui";

const URL = "https://aistudio.google.com/apikey";

export default function KeyPopup() {
  useTheme();
  const [show, setShow] = useState(false);
  const [has, setHas] = useState(false);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    popup.open = async () => { setHas(!!(await getKey())); setKey(""); setError(""); setShow(true); };
    // only greet people who haven't added a key or skipped
    Promise.all([getKey(), wasSkipped()]).then(([k, skipped]) => { if (!k && !skipped) popup.open(); }).catch(() => {});
  }, []);

  const close = () => { skip(); setShow(false); };
  async function save() {
    if (!key.trim()) return setError("Paste your key in the box first.");
    setBusy(true);
    setError("");
    try {
      await saveKey(key.trim());
      setShow(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "center", backgroundColor: "#0006", padding: 16 }}>
        <ScrollView style={{ flexGrow: 0, borderRadius: 18, backgroundColor: c.paper }} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
          <Text style={ui.title}>Skip the typing ♡</Text>
          <Text style={ui.body}>Washi Week can read your timetable and grading sheet from a photo or PDF. It uses Google’s AI, Gemini, which needs your own free key (like a password just for this).</Text>
          <Box title="How to get it (about 2 minutes)">
            <Text style={ui.body}>1. Open the page below and sign in with Google.</Text>
            <Text accessibilityRole="link" style={{ fontFamily: bold, color: c.accent, textDecorationLine: "underline" }} onPress={() => Linking.openURL(URL)}>Open Google AI Studio ↗</Text>
            <Text style={ui.body}>2. Accept the terms if asked.</Text>
            <Text style={ui.body}>3. Tap “Create API key” (or use the one already listed).</Text>
            <Text style={ui.body}>4. Copy it, come back here and paste it.</Text>
          </Box>
          <TextInput style={[ui.input, ui.field, { borderWidth: 1 }]} value={key} onChangeText={setKey} placeholder="Paste your key here" placeholderTextColor={c.muted}
            autoCapitalize="none" autoCorrect={false} secureTextEntry />
          {!!error && <Text style={{ color: c.danger }}>{error}</Text>}
          <Text style={[ui.body, { fontSize: 12 }]}>No card needed, but there are daily limits. You need to be 18+. On the free plan Google may use what you upload to improve its products, so crop out private details. Your key stays on this phone.</Text>
          {busy ? <ActivityIndicator color={c.accent} /> : <Primary label="Save key" onPress={save} />}
          {has && <Link label="Remove my saved key" onPress={async () => { await removeKey(); setShow(false); }} />}
          <View><Link label={has ? "Close" : "Skip, I’ll type it in myself"} onPress={close} /></View>
          {!has && <Text style={[ui.body, { fontSize: 12, textAlign: "center" }]}>You can add it later in Account.</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
