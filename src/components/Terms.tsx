import { ReactNode, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ui } from "./ui";

export const TERMS = ["Prelims", "Midterms", "Semi-Finals", "Finals"];

/** the four drop-downs shared by Flashcards and Notes */
export default function Terms({ count, children }: { count: (term: string) => number; children: (term: string) => ReactNode }) {
  const [open, setOpen] = useState<string[]>([]);
  return TERMS.map((term) => {
    const shown = open.includes(term), n = count(term);
    return (
      <View key={term} style={ui.card}>
        <Pressable accessibilityRole="button" onPress={() => setOpen(shown ? open.filter((x) => x !== term) : [...open, term])}>
          <Text style={[ui.title, { fontSize: 17 }]}>{shown ? "▾" : "▸"} {term}{n ? ` (${n})` : ""}</Text>
        </Pressable>
        {shown && children(term)}
      </View>
    );
  });
}
