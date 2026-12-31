import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Terms from "../components/Terms";
import { Button, ui } from "../components/ui";
import { addCard, Card, loadCards, removeCard } from "../lib/flashcards";
import { bold, c, useTheme } from "../lib/theme";

export default function Flashcards() {
  useTheme();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [cards, setCards] = useState<Card[]>([]);
  const bottom = useSafeAreaInsets().bottom;
  const reload = () => loadCards().then(setCards);
  useFocusEffect(useCallback(() => { reload(); }, []));

  const add = (term: string) => addCard(code, term).then(reload)
    .catch((e: Error) => Alert.alert("Couldn’t add that file", e.message));
  const remove = (card: Card) => Alert.alert("Remove these flashcards?", card.name, [
    { text: "Cancel", style: "cancel" },
    { text: "Remove", style: "destructive", onPress: () => { removeCard(card.id).then(reload); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 40, gap: 12 }}>
      <Stack.Screen options={{ title: `${code} flashcards` }} />
      <Text style={ui.body}>Add your own HTML flashcards here. Making flashcards inside the app is still coming.</Text>
      <Terms count={(term) => cards.filter((x) => x.code === code && x.term === term).length}>
        {(term) => (
          <>
            {cards.filter((x) => x.code === code && x.term === term).map((x) => (
              <View key={x.id} style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: c.line }}>
                <Text style={{ flex: 1, paddingVertical: 10, fontFamily: bold, color: c.text }}
                  onPress={() => router.push({ pathname: "/flashcard", params: { id: x.id, name: x.name } })}>{x.name} ›</Text>
                <Text accessibilityLabel="Remove" style={[ui.body, { padding: 10 }]} onPress={() => remove(x)}>✕</Text>
              </View>
            ))}
            <Button label="+ Add HTML file" onPress={() => add(term)} />
          </>
        )}
      </Terms>
    </ScrollView>
  );
}
