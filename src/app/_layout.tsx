import { ZenMaruGothic_500Medium, ZenMaruGothic_700Bold, useFonts } from "@expo-google-fonts/zen-maru-gothic";
import { Stack } from "expo-router";
import { bold, c } from "../lib/theme";

export default function Root() {
  const [ready] = useFonts({ ZenMaruGothic_500Medium, ZenMaruGothic_700Bold });
  if (!ready) return null;
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.paper }, headerTintColor: c.text, headerTitleStyle: { fontFamily: bold }, contentStyle: { backgroundColor: c.paper } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
