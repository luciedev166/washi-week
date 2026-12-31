import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { bold, c, font, themed } from "../lib/theme";
import { Art, tapeStyle } from "./washi";

export const ui = themed(() => StyleSheet.create({
  title: { fontFamily: bold, fontSize: 22, color: c.text },
  body: { fontFamily: font, color: c.muted },
  card: { backgroundColor: c.card, borderColor: c.marked, borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 },
  row: { flexDirection: "row", gap: 4 },
  chip: { flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: c.line, backgroundColor: c.card },
  box: { backgroundColor: c.soft, borderRadius: 12, padding: 12, gap: 8 },
  head: { fontFamily: bold, fontSize: 14, color: c.text },
  field: { backgroundColor: c.card, borderBottomWidth: 0, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 8 },
  input: { fontFamily: font, color: c.text, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 4 },
  button: { backgroundColor: c.soft, borderRadius: 12, padding: 12, alignItems: "center" },
}));

export const Button = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" style={ui.button} onPress={onPress}>
    <Text style={{ fontFamily: bold, color: c.text }}>{label}</Text>
  </Pressable>
);

/** one titled, faintly tinted step of a form */
export const Box = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={ui.box}><Text style={ui.head}>{title}</Text>{children}</View>
);
/** the one button that stands out */
export const Primary = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" style={[ui.button, { backgroundColor: c.accent }]} onPress={onPress}>
    <Text style={{ fontFamily: bold, color: c.onAccent }}>{label}</Text>
  </Pressable>
);
export const Link = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Text accessibilityRole="button" style={[ui.body, { textAlign: "center", padding: 8 }]} onPress={onPress}>{label}</Text>
);

export const Toggle = ({ options, value, onChange }: { options: string[]; value: number; onChange: (i: number) => void }) => (
  <View style={{ flexDirection: "row", backgroundColor: c.soft, borderRadius: 20, padding: 3 }}>
    {options.map((o, i) => (
      <Pressable key={o} onPress={() => onChange(i)} style={{ paddingHorizontal: 14, paddingVertical: 5, borderRadius: 17, backgroundColor: value === i ? c.card : "transparent" }}>
        <Text style={{ fontFamily: bold, color: c.text, fontSize: 13 }}>{o}</Text>
      </Pressable>
    ))}
  </View>
);

export const Fab = ({ onPress, children }: { onPress: () => void; children?: ReactNode }) => (
  <Pressable accessibilityRole="button" accessibilityLabel="Add" onPress={onPress}
    style={{ position: "absolute", right: 16, bottom: 24, width: 52, height: 52, borderRadius: 26, backgroundColor: c.accent, alignItems: "center", justifyContent: "center" }}>
    {children ?? <Text style={{ color: c.onAccent, fontSize: 28 }}>+</Text>}
  </Pressable>
);

type Option = { label: string; hint: string; onPress: () => void };
export const Sheet = ({ visible, title, note, options, onClose }: { visible: boolean; title: string; note: string; options: Option[]; onClose: () => void }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0004" }} onPress={onClose}>
      <View style={{ backgroundColor: c.paper, padding: 20, paddingBottom: 36, gap: 10, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
        <Art name="ribbon" width={56} style={tapeStyle} />
        <Text style={ui.title}>{title}</Text>
        <Text style={ui.body}>{note}</Text>
        {options.map((o) => (
          <Pressable key={o.label} style={ui.card} onPress={() => { onClose(); o.onPress(); }}>
            <Text style={{ fontFamily: bold, color: c.text }}>{o.label}</Text>
            <Text style={ui.body}>{o.hint}</Text>
          </Pressable>
        ))}
      </View>
    </Pressable>
  </Modal>
);
