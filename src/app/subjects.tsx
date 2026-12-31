import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ui } from "../components/ui";

export default function Subjects() {
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1, padding: 16, gap: 8 }}>
      <Text style={ui.title}>Subjects</Text>
      <Text style={ui.body}>This page comes after Schedule.</Text>
    </SafeAreaView>
  );
}
