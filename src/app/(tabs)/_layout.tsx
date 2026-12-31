import { Tabs } from "expo-router";
import { bold, c, isWashi, useTheme } from "../../lib/theme";

export default function Layout() {
  useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarPosition: "top", sceneStyle: { backgroundColor: "transparent" },
      tabBarStyle: isWashi() ? { backgroundColor: c.paper, borderBottomWidth: 3, borderBottomColor: c.marked, elevation: 0 } : { backgroundColor: c.card, borderBottomColor: c.line },
      tabBarActiveTintColor: isWashi() ? c.text : c.accent, tabBarInactiveTintColor: c.muted,
      // washi themes: tabs that stick out like scrapbook bookmarks
      ...(isWashi() && { tabBarActiveBackgroundColor: c.marked, tabBarInactiveBackgroundColor: c.soft, tabBarLabelPosition: "beside-icon" as const,
        tabBarItemStyle: { borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: "hidden" as const, marginHorizontal: 1, marginTop: 6, paddingHorizontal: 0 } }),
      tabBarIcon: () => null, tabBarIconStyle: { display: "none" },
      tabBarLabelStyle: { fontFamily: bold, fontSize: 14 } }}>
      <Tabs.Screen name="index" options={{ title: "Schedule" }} />
      <Tabs.Screen name="subjects" options={{ title: "Subjects" }} />
      <Tabs.Screen name="tasks" options={{ title: "Tasks" }} />
      <Tabs.Screen name="account" options={{ title: "Account" }} />
    </Tabs>
  );
}
