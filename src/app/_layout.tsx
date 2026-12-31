import { ZenMaruGothic_500Medium, ZenMaruGothic_700Bold, useFonts } from "@expo-google-fonts/zen-maru-gothic";
import { Tabs } from "expo-router";
import { bold, c } from "../lib/theme";

export default function Layout() {
  const [ready] = useFonts({ ZenMaruGothic_500Medium, ZenMaruGothic_700Bold });
  if (!ready) return null;
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarPosition: "top", sceneStyle: { backgroundColor: c.paper },
      tabBarStyle: { backgroundColor: c.card }, tabBarActiveTintColor: c.accent,
      tabBarIcon: () => null, tabBarIconStyle: { display: "none" },
      tabBarLabelStyle: { fontFamily: bold, fontSize: 14 } }}>
      <Tabs.Screen name="index" options={{ title: "Schedule" }} />
      <Tabs.Screen name="subjects" options={{ title: "Subjects" }} />
      <Tabs.Screen name="tasks" options={{ title: "Tasks" }} />
    </Tabs>
  );
}
