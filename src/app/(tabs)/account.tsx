import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import CountryPicker, { countryName } from "../../components/CountryPicker";
import { Art, tapeStyle } from "../../components/washi";
import { Button, ui } from "../../components/ui";
import { popup } from "../../lib/gemini";
import { getCountry, setCountry } from "../../lib/holidays";
import { Person, restore, signIn, signOut } from "../../lib/google";
import { getLimit, LIMITS, setLimit } from "../../lib/schedule";
import { lastSynced, sync } from "../../lib/sync";
import { bold, c, setTheme, theme, Theme, THEMES, useTheme } from "../../lib/theme";

const when = (at: string | null) => {
  if (!at) return "Not synced yet";
  const date = new Date(at).toDateString();
  return `Last synced ${date === new Date().toDateString() ? "today" : date.slice(4, 10)}`;
};

export default function Account() {
  useTheme();
  const [me, setMe] = useState<Person | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [limit, setHours] = useState(getLimit);
  const [country, setShown] = useState(getCountry);
  const [picking, setPicking] = useState(false);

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
          <Art name="tape" width={70} style={tapeStyle} />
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
      <Button label="Gemini key: add or change" onPress={() => popup.open(true)} />
      <Text style={[ui.title, { fontSize: 17, marginTop: 8 }]}>Theme</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(Object.keys(THEMES) as Theme[]).map((t) => (
          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: t === theme }} onPress={() => setTheme(t)}
            style={[ui.card, { width: "48%", alignItems: "center" }, t === theme && { backgroundColor: c.marked, borderColor: c.accent }]}>
            <Art name="flower" width={16} style={{ position: "absolute", top: -7, right: 6 }} />
            <Text style={{ fontFamily: bold, color: c.text }}>{THEMES[t]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[ui.title, { fontSize: 17, marginTop: 8 }]}>Holidays</Text>
      <Button label={`${countryName(country)} ▾`} onPress={() => setPicking(true)} />
      <Text style={[ui.body, { fontSize: 11 }]}>Holiday data outside the Philippines: date-holidays (CC BY-SA)</Text>
      {picking && <CountryPicker value={country} onClose={() => setPicking(false)}
        onPick={(code) => { setCountry(code); setShown(code); setPicking(false); }} />}
      <Text style={[ui.title, { fontSize: 17, marginTop: 8 }]}>Overloaded days</Text>
      <Text style={ui.body}>Call a day overloaded when free time is under:</Text>
      <View style={ui.row}>
        {LIMITS.map((h) => (
          <Pressable key={h} accessibilityRole="button" accessibilityState={{ selected: h === limit }} onPress={() => { setLimit(h); setHours(h); }}
            style={[ui.chip, { paddingVertical: 10 }, h === limit && { backgroundColor: c.marked, borderColor: c.accent }]}>
            <Text style={{ fontFamily: bold, color: c.text, fontSize: 13 }}>{h === 0 ? "Off" : h === 1 ? "1 hr" : `${h} hrs`}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
