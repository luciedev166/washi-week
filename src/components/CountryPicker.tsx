import { useMemo, useState } from "react";
import { FlatList, Modal, Text, TextInput, View } from "react-native";
import { countries } from "../lib/holidays";
import { c } from "../lib/theme";
import { Link, ui } from "./ui";

export const countryName = (code: string) => (code === "none" ? "None" : countries().find(([k]) => k === code)?.[1] ?? code);

export default function CountryPicker({ value, onPick, onClose }: { value: string; onPick: (code: string) => void; onClose: () => void }) {
  const [find, setFind] = useState("");
  const all = useMemo<[string, string][]>(() => [["none", "None"], ...countries()], []);
  const shown = all.filter(([, name]) => name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.paper, padding: 16, paddingTop: 48, gap: 8 }}>
        <Text style={ui.title}>Holidays for</Text>
        <TextInput style={[ui.input, ui.field]} value={find} onChangeText={setFind} placeholder="Search countries" placeholderTextColor={c.muted} />
        <FlatList data={shown} keyExtractor={([code]) => code} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6 }}
          renderItem={({ item: [code, name] }) => (
            <Text accessibilityRole="button" accessibilityState={{ selected: code === value }} onPress={() => onPick(code)}
              style={[ui.card, ui.head, code === value && { backgroundColor: c.marked, borderColor: c.accent }]}>{name}</Text>
          )} />
        <Link label="Cancel" onPress={onClose} />
      </View>
    </Modal>
  );
}
