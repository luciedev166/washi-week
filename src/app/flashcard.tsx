import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { ui } from "../components/ui";
import { readCard } from "../lib/flashcards";
import { c, useTheme } from "../lib/theme";

export default function Flashcard() {
  useTheme();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const [html, setHtml] = useState<string>();
  const [error, setError] = useState("");
  useEffect(() => { readCard(id).then(setHtml).catch((e: Error) => setError(e.message)); }, [id]);

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: name }} />
      {error ? <Text style={[ui.body, { padding: 16 }]}>{error}</Text>
        : html === undefined ? <ActivityIndicator color={c.accent} style={{ marginTop: 32 }} />
        // the made-up address lets a card save its own progress, separately from other cards
        : <WebView source={{ html, baseUrl: `https://card-${id}.flashcards.invalid/` }} />}
    </SafeAreaView>
  );
}
