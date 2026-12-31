import { useEffect, useState } from "react";
import { Modal, Platform, Text, View } from "react-native";
import { cancel, useProgress } from "../lib/progress";
import { c, useTheme } from "../lib/theme";
import { Link, ui } from "./ui";
import { Art } from "./washi";

const mono = Platform.OS === "ios" ? "Menlo" : "monospace";

export default function ProgressPopup() {
  useTheme();
  const lines = useProgress();
  const open = lines.length > 0;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    setTick(0);
    const timer = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(timer);
  }, [open]);

  const seconds = Math.floor(tick / 2);
  const text = { fontFamily: mono, fontSize: 12, color: "#F3EEDF" };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={cancel}>
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: "#0006", padding: 24 }}>
        <View style={{ backgroundColor: c.paper, borderRadius: 18, padding: 14, gap: 10 }}>
          <Art name="cat" width={80} style={{ alignSelf: "center" }} />
          <Text style={[ui.title, { fontSize: 18, textAlign: "center" }]}>Reading it for you ♡</Text>
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: "#1C2338", borderRadius: 10, padding: 12, gap: 4, minHeight: 110 }}>
            {lines.map((line, i) => (
              // finished steps get a tick, the current one grows dots
              <Text key={i} style={text}>{`> ${line} ${i < lines.length - 1 ? "✓" : ".".repeat((tick % 12) + 1)}`}</Text>
            ))}
            {seconds >= 20 && <Text style={[text, { color: "#FFE7A8" }]}>still going, big files take longer</Text>}
            <Text style={[text, { color: "#AEB8CF" }]}>{seconds}s</Text>
          </View>
          <Link label="Cancel" onPress={cancel} />
        </View>
      </View>
    </Modal>
  );
}
