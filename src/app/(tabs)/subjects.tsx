import { useTheme } from "../../lib/theme";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { Art, tapeStyle } from "../../components/washi";
import { ui } from "../../components/ui";
import { Book, combine, toGrade } from "../../lib/grades";
import { ClassEntry, load } from "../../lib/schedule";
import Storage from "expo-sqlite/kv-store";

export default function Subjects() {
  useTheme();
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [book, setBook] = useState<Book>({});
  useFocusEffect(useCallback(() => {
    load().then(setClasses);
    Storage.getItem("grades").then((v) => setBook(JSON.parse(v ?? "{}")));
  }, []));
  const subjects = new Map(classes.map((e) => [e.code || e.subject, e.subject]));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 22, flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      {subjects.size === 0 && <Art name="cat" width={110} />}
      {subjects.size === 0 && <Text style={ui.body}>Add your classes in Schedule and they’ll show up here.</Text>}
      {[...subjects].map(([code, name]) => (
        <Pressable key={code} style={[ui.card, { width: "47%", aspectRatio: 1, justifyContent: "space-between" }]}
          onPress={() => router.push({ pathname: "/subject", params: { code } })}>
          <Art name="tape" width={64} style={tapeStyle} />
          <Art name="flower" width={20} style={{ position: "absolute", right: 8, top: 10 }} />
          <Text style={ui.title}>{code}</Text>
          {name !== code && <Text style={ui.body} numberOfLines={2}>{name}</Text>}
          <Text style={ui.body}>Grade: {toGrade(combine(book[code]?.cats ?? []).pct, book[code]?.pass ?? "")}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
