import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Art, tapeStyle } from "../components/washi";
import { Button, ui } from "../components/ui";
import { combine, toGrade } from "../lib/grades";
import { ClassEntry, load } from "../lib/schedule";
import { bold, c, useTheme } from "../lib/theme";
import { useGrading } from "../lib/useBook";

export default function Subject() {
  useTheme();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [g] = useGrading(code);
  const { pct, covered } = combine(g.cats);
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [picking, setPicking] = useState<"/flashcards" | "/notes">();
  const bottom = useSafeAreaInsets().bottom;
  useFocusEffect(useCallback(() => { load().then(setClasses); }, []));
  const subjects = new Map(classes.map((e) => [e.code || e.subject, e.subject]));

  /** a button that drops down the list of subjects */
  const menu = (label: string, pathname: "/flashcards" | "/notes") => (
    <>
      <Button label={`${label} ${picking === pathname ? "▴" : "▾"}`} onPress={() => setPicking(picking === pathname ? undefined : pathname)} />
      {picking === pathname && (
        <View style={[ui.card, { gap: 0 }]}>
          {[...subjects].map(([key, name]) => (
            <Pressable key={key} accessibilityRole="button" style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}
              onPress={() => { setPicking(undefined); router.push({ pathname, params: { code: key } }); }}>
              <Text style={{ fontFamily: bold, color: c.text }}>{key} ›</Text>
              {name !== key && <Text style={ui.body}>{name}</Text>}
            </Pressable>
          ))}
        </View>
      )}
    </>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 16, alignItems: "center" }}>
      <Stack.Screen options={{ title: code }} />
      <View style={[ui.card, { width: 200, height: 200, alignItems: "center", justifyContent: "center" }]}>
        <Art name="tape" width={90} style={tapeStyle} />
        <Art name="sparkle" width={24} style={{ position: "absolute", top: -8, right: 10 }} />
        <Text style={ui.body}>Estimated grade</Text>
        <Text style={[ui.title, { fontSize: 56 }]}>{toGrade(pct, g.pass)}</Text>
        <Text style={ui.body}>{pct === null ? "No scores yet" : `${pct.toFixed(1)}% so far`}</Text>
      </View>
      {pct !== null && <Text style={ui.body}>Based on {covered.toFixed(0)}% of the course.{g.pass ? "" : " Set the passing mark to see a grade."}</Text>}
      <View style={{ alignSelf: "stretch", gap: 12 }}>
        <Button label="Grade tracker" onPress={() => router.push({ pathname: "/grades", params: { code } })} />
        {menu("Flashcards", "/flashcards")}
        {menu("Notes", "/notes")}
      </View>
    </ScrollView>
  );
}
