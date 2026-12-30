import { Pressable, StyleSheet, Text } from "react-native";
import { bold, c, font } from "../lib/theme";

export const ui = StyleSheet.create({
  title: { fontFamily: bold, fontSize: 22, color: c.text },
  body: { fontFamily: font, color: c.muted },
  card: { backgroundColor: c.card, borderColor: c.marked, borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 },
  row: { flexDirection: "row", gap: 4 },
  chip: { flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: c.line },
  input: { fontFamily: font, color: c.text, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 4 },
  button: { backgroundColor: c.soft, borderRadius: 12, padding: 12, alignItems: "center" },
});

export const Button = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" style={ui.button} onPress={onPress}>
    <Text style={{ fontFamily: bold, color: c.text }}>{label}</Text>
  </Pressable>
);
