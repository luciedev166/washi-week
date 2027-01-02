import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { clock, toMinutes } from "../lib/schedule";
import { bold, c, font } from "../lib/theme";
import { ui } from "./ui";

const SIZE = 250, MID = SIZE / 2, RING = 98;
const two = (n: number) => String(n).padStart(2, "0");
/** where a spot sits on the dial, as degrees clockwise from 12 */
const spot = (deg: number) => ({ x: MID + RING * Math.sin((deg * Math.PI) / 180), y: MID - RING * Math.cos((deg * Math.PI) / 180) });

/** "2 hr 30 min" */
export const howLong = (m: number) => [m >= 60 && `${Math.floor(m / 60)} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ");

/** duration picks a length (hours and minutes, no AM or PM). small is the quieter look */
type Props = { label: string; value: string; onChange: (v: string) => void; startAt?: string; duration?: boolean; small?: boolean };

/** a block that opens a clock. The value stays "HH:MM" (24-hour) behind the scenes */
export default function TimeField({ label, value, onChange, startAt, duration, small }: Props) {
  const [picked, setPicked] = useState<number>(); // minutes after midnight, undefined while closed
  const [onMinutes, setOnMinutes] = useState(false);
  const touch = useRef({ x: 0, y: 0, dragged: false });
  const now = picked ?? 0;
  const hour = duration ? Math.floor(now / 60) : Math.floor(now / 60) % 12 || 12, minute = now % 60, pm = now >= 720;
  const asValue = `${two(Math.floor(now / 60))}:${two(minute)}`;

  const open = () => {
    setOnMinutes(false);
    setPicked([value, startAt ?? "", "08:00"].map(toMinutes).find((m) => !isNaN(m)));
  };
  const close = () => setPicked(undefined);
  const setHour = (h: number) => setPicked((t = 0) => ((h % 12) + (t >= 720 ? 12 : 0)) * 60 + (t % 60));
  const setMinute = (m: number) => setPicked((t = 0) => t - (t % 60) + ((m + 60) % 60));
  const setPm = (on: boolean) => setPicked((t = 0) => (t % 720) + (on ? 720 : 0));

  // turns the finger's position into an hour or a minute
  const aim = (x: number, y: number, snap = false) => {
    const deg = ((Math.atan2(x - MID, MID - y) * 180) / Math.PI + 360) % 360;
    if (!onMinutes) setHour(Math.round(deg / 30));
    else setMinute(snap ? Math.round(deg / 30) * 5 : Math.round(deg / 6));
  };

  const end = spot(onMinutes ? minute * 6 : hour * 30);
  const chosen = onMinutes ? minute : hour;
  const box = (text: string, on: boolean, press: () => void, name: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={press}
      style={{ width: 88, height: 72, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.marked : c.soft }}>
      <Text style={{ fontFamily: bold, fontSize: 40, color: c.text }}>{text}</Text>
    </Pressable>
  );
  const action = (text: string, press: () => void) => (
    <Text accessibilityRole="button" onPress={press} style={{ fontFamily: bold, color: c.accent, padding: 12 }}>{text}</Text>
  );

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={duration ? label : `${label} time`} onPress={open}
        style={[ui.card, { flex: 1, gap: 2, padding: 8 }, small && { gap: 0, paddingVertical: 4, borderWidth: 1, borderColor: c.line }]}>
        <Text style={[ui.body, { fontSize: 11 }]}>{label}</Text>
        <Text style={{ fontFamily: value || !small ? bold : font, fontSize: small ? 14 : 17, color: value ? c.text : c.muted }}>{!value ? "Tap to set" : duration ? howLong(toMinutes(value)) : clock(value)}</Text>
      </Pressable>
      <Modal visible={picked !== undefined} transparent animationType="fade" onRequestClose={close}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0006", padding: 16 }}>
          <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={close} />
          <View style={{ width: "100%", maxWidth: 320, backgroundColor: c.paper, borderRadius: 24, padding: 16, gap: 16 }}>
            <Text style={ui.head}>{duration ? `${label} (hours : minutes)` : `${label} time`}</Text>
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
              {box(String(hour), !onMinutes, () => setOnMinutes(false), "Hour")}
              <Text style={{ fontFamily: bold, fontSize: 36, color: c.text }}>:</Text>
              {box(two(minute), onMinutes, () => setOnMinutes(true), "Minute")}
              {!duration && <View style={{ marginLeft: 6, borderRadius: 10, borderWidth: 1, borderColor: c.line, overflow: "hidden" }}>
                {[false, true].map((p) => (
                  <Pressable key={String(p)} accessibilityRole="button" accessibilityState={{ selected: pm === p }} onPress={() => setPm(p)}
                    style={{ width: 48, height: 35, alignItems: "center", justifyContent: "center", backgroundColor: pm === p ? c.marked : c.card }}>
                    <Text style={{ fontFamily: bold, color: pm === p ? c.text : c.muted }}>{p ? "PM" : "AM"}</Text>
                  </Pressable>
                ))}
              </View>}
            </View>

            <View style={{ width: SIZE, height: SIZE, alignSelf: "center", borderRadius: MID, backgroundColor: c.soft }}
              accessible accessibilityRole="adjustable" accessibilityLabel={onMinutes ? "Minute" : "Hour"} accessibilityValue={{ text: String(chosen) }}
              accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
              onAccessibilityAction={(e) => {
                const by = e.nativeEvent.actionName === "increment" ? 1 : -1;
                if (onMinutes) setMinute(minute + by); else setHour(hour + by + 12);
              }}
              onStartShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={({ nativeEvent: e }) => { touch.current = { x: e.locationX, y: e.locationY, dragged: false }; aim(e.locationX, e.locationY); }}
              onResponderMove={({ nativeEvent: e }) => {
                if (Math.hypot(e.locationX - touch.current.x, e.locationY - touch.current.y) > 8) touch.current.dragged = true;
                if (touch.current.dragged) aim(e.locationX, e.locationY);
              }}
              onResponderRelease={({ nativeEvent: e }) => {
                // a tap lands on the nearest 5 minutes; dragging picks the exact minute
                aim(e.locationX, e.locationY, !touch.current.dragged);
                if (!onMinutes) setOnMinutes(true);
              }}>
              {/* nothing inside takes touches, so positions are always measured from the dial */}
              <View pointerEvents="none">
                <Svg width={SIZE} height={SIZE}>
                  <Line x1={MID} y1={MID} x2={end.x} y2={end.y} stroke={c.accent} strokeWidth={2} />
                  <Circle cx={MID} cy={MID} r={4} fill={c.accent} />
                  <Circle cx={end.x} cy={end.y} r={20} fill={c.accent} />
                  {onMinutes && minute % 5 !== 0 && <Circle cx={end.x} cy={end.y} r={3} fill={c.onAccent} />}
                </Svg>
                {Array.from({ length: 12 }, (_, i) => {
                  const n = onMinutes ? i * 5 : duration ? i : i || 12, at = spot(i * 30);
                  return (
                    <Text key={i} style={{ position: "absolute", left: at.x - 20, top: at.y - 20, width: 40, lineHeight: 40, textAlign: "center", fontFamily: bold, color: n === chosen ? c.onAccent : c.text }}>
                      {onMinutes ? two(n) : n}
                    </Text>
                  );
                })}
              </View>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
              {action("Cancel", close)}
              {action("OK", () => { onChange(asValue); close(); })}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
