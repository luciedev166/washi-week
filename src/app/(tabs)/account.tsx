import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Button, ui } from "../../components/ui";
import { Person, restore, signIn, signOut } from "../../lib/google";
import { lastSynced, sync } from "../../lib/sync";
import { bold, c } from "../../lib/theme";

const when = (at: string | null) => {
  if (!at) return "Not synced yet";
  const date = new Date(at).toDateString();
  return `Last synced ${date === new Date().toDateString() ? "today" : date.slice(4, 10)}`;
};

export default function Account() {
  const [me, setMe] = useState<Person | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const show = async (p: Person | null) => {
    setAt(p ? await lastSynced(p.id) : null);
    setMe(p);
  };
  /** one thing at a time, with any error shown */
  const run = async (title: string, job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (e) {
      const { message, code } = e as Error & { code?: string };
      Alert.alert(title, code === "10" ? "Google doesn’t recognise this build. Check the package name and SHA-1 on your Android client ID." : message);
    } finally {
      setBusy(false);
    }
  };
  // stay quiet if this fails: tapping Sign in will say why
  useEffect(() => { restore().then(show).catch(() => {}).finally(() => setBusy(false)); }, []);

  const syncNow = (p: Person) => run("Couldn’t sync", async () => {
    await sync(p.id);
    setAt(await lastSynced(p.id));
  });

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
      <View style={{ alignItems: "center", paddingVertical: 8, gap: 2 }}>
        <View style={{ width: 58, height: 58, borderRadius: 29, marginBottom: 8, backgroundColor: c.marked, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: bold, fontSize: 24, color: c.text }}>{me ? me.name.charAt(0).toUpperCase() : "♡"}</Text>
        </View>
        <Text style={[ui.title, { fontSize: 17 }]}>{me ? me.name : "Not signed in"}</Text>
        <Text style={ui.body}>{me ? me.email : "Sign in to keep a copy in your Google Drive."}</Text>
      </View>
      {me && (
        <View style={[ui.card, { gap: 0 }]}>
          <Text style={{ fontFamily: bold, color: c.text }}>Google Drive sync</Text>
          <Text style={ui.body}>{when(at)}</Text>
        </View>
      )}
      {busy ? <ActivityIndicator color={c.accent} style={{ padding: 12 }} /> : me ? (
        <>
          <Button label="Sync now" onPress={() => syncNow(me)} />
          <Text accessibilityRole="button" style={[ui.body, { textAlign: "center", padding: 12 }]}
            onPress={() => run("Couldn’t sign out", async () => { await signOut(); await show(null); })}>Sign out</Text>
        </>
      ) : (
        <Button label="Sign in with Google" onPress={() => run("Couldn’t sign in", async () => { await show(await signIn()); })} />
      )}
    </ScrollView>
  );
}
