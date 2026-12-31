import type { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Svg, { Defs, Path, Pattern, Rect, SvgXml } from "react-native-svg";
import { c, isWashi, useTheme } from "../lib/theme";

// Little drawings from little-hours
const art = {
  tape: { ratio: 0.275, xml: `<svg viewBox="0 0 80 22"><rect width="80" height="22" fill="#D3E2F5"/><path d="M6 0v22M22 0v22M38 0v22M54 0v22M70 0v22M0 6h80M0 17h80" stroke="#8FACD3" stroke-width="7" opacity="0.45"/></svg>` },
  sparkle: { ratio: 1, xml: `<svg viewBox="0 0 26 26"><path d="M13 1Q15 11 25 13Q15 15 13 25Q11 15 1 13Q11 11 13 1z" fill="#FFE7A8" stroke="#44516B" stroke-width="1.2"/></svg>` },
  ribbon: { ratio: 0.6, xml: `<svg viewBox="0 0 50 30"><path d="M25 12C17 2 4 0 5 11s12 8 20 3c8 5 19 8 20-3S33 2 25 12z" fill="#A9C1E0"/><path d="M23 15l-8 14 7-3 4 4 0-14zM27 15l8 14-7-3-3 4V16z" fill="#8FACD3"/><circle cx="25" cy="13" r="4" fill="#7D9BC4"/></svg>` },
  flower: { ratio: 1, xml: `<svg viewBox="0 0 40 40"><g fill="#A9C1E0"><circle cx="20" cy="9" r="8"/><circle cx="31" cy="17" r="8"/><circle cx="27" cy="30" r="8"/><circle cx="13" cy="30" r="8"/><circle cx="9" cy="17" r="8"/></g><circle cx="20" cy="21" r="6" fill="#FFE7A8"/></svg>` },
  cat: { ratio: 0.65, xml: `<svg viewBox="0 0 120 78"><ellipse cx="68" cy="52" rx="44" ry="23" fill="#FFF8F0" stroke="#C9BBAE" stroke-width="2.5"/><path d="M106 54c14 8 4 24-24 20" stroke="#C9BBAE" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M16 36L18 12l17 13zM58 36l-2-24-17 13z" fill="#C9BBAE"/><circle cx="37" cy="44" r="24" fill="#FFF8F0" stroke="#C9BBAE" stroke-width="2.5"/><path d="M25 43q5 5 10 0M41 43q5 5 10 0M34 53q2 3 4 0q2 3 4 0" stroke="#55607A" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="23" cy="51" r="4" fill="#F5C6C6"/><circle cx="52" cy="51" r="4" fill="#F5C6C6"/></svg>` },
};

/** a sticker or strip of tape; only shows in the washi themes */
export function Art({ name, width, style }: { name: keyof typeof art; width: number; style?: StyleProp<ViewStyle> }) {
  if (!isWashi()) return null;
  return (
    <View style={style} pointerEvents="none">
      <SvgXml xml={art[name].xml} width={width} height={width * art[name].ratio} />
    </View>
  );
}
export const tapeStyle = { position: "absolute", top: -12, alignSelf: "center", transform: [{ rotate: "-3deg" }] } as const;

function Tiles({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Svg width="100%" height="100%">
      <Defs><Pattern id={id} width={20} height={20} patternUnits="userSpaceOnUse">{children}</Pattern></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** behind every screen: plain paper, or squared paper with a gingham edge */
export function Page({ children }: { children: ReactNode }) {
  useTheme();
  const washi = isWashi();
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      {washi && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Tiles id="grid"><Path d="M20 0H0V20" stroke={c.line} strokeWidth={1} fill="none" /></Tiles>
        </View>
      )}
      <View style={{ flex: 1 }}>{children}</View>
      {washi && (
        <View style={{ height: 12, opacity: 0.6 }}>
          <Tiles id="check"><Path d="M0 0h10v10H0zM10 10h10v10H10z" fill={c.marked} /></Tiles>
        </View>
      )}
    </View>
  );
}
