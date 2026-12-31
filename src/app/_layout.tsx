import { ZenMaruGothic_500Medium, ZenMaruGothic_700Bold, useFonts } from "@expo-google-fonts/zen-maru-gothic";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { refreshNotifications } from "../lib/notify";
import { changed } from "../lib/schedule";
import { StatusBar } from "expo-status-bar";
import ProgressPopup from "../components/ProgressPopup";
import KeyPopup from "../components/KeyPopup";
import { Page } from "../components/washi";
import { bold, c, isDark, useTheme } from "../lib/theme";

export default function Root() {
  useTheme();
  const [ready] = useFonts({ ZenMaruGothic_500Medium, ZenMaruGothic_700Bold });
  useEffect(() => {
    changed.run = refreshNotifications;
    refreshNotifications();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") refreshNotifications(); });
    return () => sub.remove();
  }, []);
  if (!ready) return null;
  return (
    <>
    <StatusBar style={isDark() ? "light" : "dark"} />
    <Stack screenLayout={({ children }) => <Page>{children}</Page>} screenOptions={{ headerStyle: { backgroundColor: c.paper }, headerTintColor: c.text, headerTitleStyle: { fontFamily: bold }, contentStyle: { backgroundColor: "transparent" } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
    <KeyPopup />
    <ProgressPopup />
    </>
  );
}
