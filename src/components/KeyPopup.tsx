import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Modal, ScrollView, Text, TextInput, View } from "react-native";
import { getKey, popup, removeKey, saveKey, skip, wasSkipped } from "../lib/gemini";
import { bold, c, useTheme } from "../lib/theme";
import { Box, Link, Primary, ui } from "./ui";

const URL = "https://aistudio.google.com/apikey";

/** a drawing of Google's screen, so people know which button to tap */
const Example = () => (
  <View accessible accessibilityLabel="Example: in the API key details box, tap the Copy key button" style={{ gap: 4 }}>
    <View style={[ui.card, { gap: 6 }]}>
      <Text style={ui.head}>API key details</Text>
      <Text style={ui.body}>API key   ••••••••••••••••</Text>
      <View style={{ alignSelf: "flex-end", borderWidth: 2, borderColor: c.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}>
        <Text style={{ fontFamily: bold, color: c.accent }}>⧉ Copy key</Text>
      </View>
    </View>
    <Text style={{ fontFamily: bold, color: c.accent, textAlign: "right", paddingRight: 16 }}>tap this button ⬆</Text>
    <Text style={[ui.body, { fontSize: 11 }]}>Just an example. Google’s screen may look a bit different.</Text>
  </View>
);

export default function KeyPopup() {
  useTheme();
  const [show, setShow] = useState(false);
  const [ending, setEnding] = useState(""); // last 4 characters of the saved key
  const has = !!ending;
  const [inAccount, setInAccount] = useState(false);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    popup.open = async (fromAccount = false) => { setInAccount(fromAccount); setEnding((await getKey())?.slice(-4) ?? ""); setKey(""); setError(""); setShow(true); };
    // only greet people who haven't added a key or skipped
    Promise.all([getKey(), wasSkipped()]).then(([k, skipped]) => { if (!k && !skipped) popup.open(); }).catch(() => {});
  }, []);

  const close = () => { skip(); setShow(false); };
  async function save() {
    const clean = key.replace(/\s/g, ""); // drops stray spaces and line breaks from pasting
    if (!clean) return setError("Paste your key in the box first.");
    setBusy(true);
    setError("");
    try {
      await saveKey(clean); // only stored if Google accepts it, so a bad paste keeps the old key
      setShow(false);
      Alert.alert(has ? "Key changed ♡" : "Key saved ♡");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const remove = () => Alert.alert("Remove your key?", "Uploading stops working until you add one again.", [
    { text: "Cancel", style: "cancel" },
    { text: "Remove", style: "destructive", onPress: async () => { await removeKey(); setShow(false); } },
  ]);

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "center", backgroundColor: "#0006", padding: 16 }}>
        <ScrollView style={{ flexGrow: 0, borderRadius: 18, backgroundColor: c.paper }} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
          <Text style={ui.title}>{has ? "Change your key" : "Skip the typing ♡"}</Text>
          <Text style={ui.body}>{has
            ? `Your saved key ends in ${ending}. It stays until a new one works.`
            : "Washi Week can read your timetable and grading sheet from a photo or PDF. It uses Google’s AI, Gemini, which needs your own free key (like a password just for this)."}</Text>
          <Box title={has ? "How to change it" : "How to get it (about 2 minutes)"}>
            <Text style={ui.body}>1. Open the page below and sign in with Google.{has ? "" : " Accept the terms if asked."}</Text>
            <Text accessibilityRole="link" style={{ fontFamily: bold, color: c.accent, textDecorationLine: "underline" }} onPress={() => Linking.openURL(URL)}>Open Google AI Studio ↗</Text>
            <Text style={ui.body}>{has ? "2. Tap “Create API key” to make a new one." : "2. Tap “Create API key” (or tap the one already listed)."}</Text>
            <Text style={ui.body}>3. Tap “Copy key”. No need to highlight the text yourself.</Text>
            <Example />
            <Text style={ui.body}>{has ? "4. Come back, paste it below and tap “Replace key”." : "4. Come back, paste it below and tap “Save key”."}</Text>
            {has && <Text style={ui.body}>If someone else saw your old key, delete it in AI Studio too.</Text>}
          </Box>
          {!has && !inAccount && <Text style={[ui.body, { fontFamily: bold }]}>You can change your key any time in the Account tab.</Text>}
          <TextInput style={[ui.input, ui.field, { borderWidth: 1 }]} value={key} onChangeText={setKey} placeholder={has ? "Paste your new key here" : "Paste your key here"} placeholderTextColor={c.muted}
            autoCapitalize="none" autoCorrect={false} secureTextEntry />
          {!!error && <Text style={{ color: c.danger }}>{error}</Text>}
          <Text style={[ui.body, { fontSize: 12 }]}>No card needed, but there are daily limits. You need to be 18+. On the free plan Google may use what you upload to improve its products, so crop out private details. Your key stays on this phone.</Text>
          {busy ? <ActivityIndicator color={c.accent} /> : <Primary label={has ? "Replace key" : "Save key"} onPress={save} />}
          {has && <Link label="Remove my saved key" onPress={remove} />}
          <View><Link label={has || inAccount ? "Close" : "Skip, I’ll type it in myself"} onPress={close} /></View>
          {!has && !inAccount && <Text style={[ui.body, { fontSize: 12, textAlign: "center" }]}>You can add it later in the Account tab.</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
