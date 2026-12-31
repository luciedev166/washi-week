import { router, Stack, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { Button, ui } from "../components/ui";
import { combine, toGrade } from "../lib/grades";
import { useGrading } from "../lib/useBook";

export default function Subject() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [g] = useGrading(code);
  const { pct, covered } = combine(g.cats);
  return (
    <View style={{ padding: 16, gap: 16, alignItems: "center" }}>
      <Stack.Screen options={{ title: code }} />
      <View style={[ui.card, { width: 200, height: 200, alignItems: "center", justifyContent: "center" }]}>
        <Text style={ui.body}>Estimated grade</Text>
        <Text style={[ui.title, { fontSize: 56 }]}>{toGrade(pct, g.pass)}</Text>
        <Text style={ui.body}>{pct === null ? "No scores yet" : `${pct.toFixed(1)}% so far`}</Text>
      </View>
      {pct !== null && <Text style={ui.body}>Based on {covered.toFixed(0)}% of the course.{g.pass ? "" : " Set the passing mark to see a grade."}</Text>}
      <View style={{ alignSelf: "stretch" }}><Button label="Grade tracker" onPress={() => router.push({ pathname: "/grades", params: { code } })} /></View>
    </View>
  );
}
