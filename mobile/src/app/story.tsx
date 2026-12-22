import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { JourneyArt, chapterAt, H, W, type SvgKit } from "../components/journeyArt";
import { C } from "../lib/theme";
import { markStorySeen } from "../lib/store";

const NATIVE: SvgKit = { Svg, G, Path, Circle, Rect, Ellipse, Line, Text: SvgText };

const CHAPTERS = [
  { title: "1 · Job chahiye…", text: "T-shirt, jeans and a phone full of “no vacancy”. Make a free profile and resume on CareerChinta in minutes." },
  { title: "2 · Interview day", text: "3-piece suit, full confidence. Companies find you and book an interview slot. Every update in one place." },
  { title: "3 · Job mil gayi! 🎉", text: "Offer letter in hand, joining tracked. Career ki chinta khatam." },
];

/** Scroll story: the picture stays still and your swipe plays it forward or back. */
export default function Story() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [p, setP] = useState(0);
  const artH = Math.round((width * H) / W);
  const travel = height * 3; // how far you swipe to go from start to finish
  const ch = chapterAt(p);
  useEffect(() => { markStorySeen().catch(() => {}); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      {/* pinned picture and caption */}
      <View style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <Text style={s.hint}>Swipe up to see your journey ↑</Text>
        <View style={{ width, height: artH, marginTop: 10 }}>
          <JourneyArt K={NATIVE} p={p} width={width} height={artH} />
        </View>
        <View style={s.bar}><View style={[s.fill, { width: `${p * 100}%` }]} /></View>
        <View style={s.caption}>
          <Text style={s.title}>{CHAPTERS[ch].title}</Text>
          <Text style={s.text}>{CHAPTERS[ch].text}</Text>
        </View>
      </View>

      {/* invisible tall list that turns your swipe into progress */}
      <ScrollView
        style={StyleSheet.absoluteFill}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => setP(Math.min(1, Math.max(0, e.nativeEvent.contentOffset.y / travel)))}
      >
        <View style={{ height: travel + height }} pointerEvents="none" />
      </ScrollView>

      <View style={[s.actions, { paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
        {p > 0.85 ? (
          <Pressable accessibilityRole="button" onPress={() => router.replace("/login")} style={({ pressed }) => [s.cta, pressed && { opacity: 0.8 }]}>
            <Text style={s.ctaText}>Start your journey, free →</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.replace("/login")} hitSlop={10}>
            <Text style={s.skip}>Skip</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  hint: { color: C.amber, fontWeight: "700", fontSize: 13, textAlign: "center" },
  bar: { height: 5, backgroundColor: "#334155" },
  fill: { height: 5, backgroundColor: C.orange },
  caption: { margin: 16, padding: 16, borderRadius: 16, backgroundColor: "#1f2937", gap: 6 },
  title: { color: "#fff", fontSize: 18, fontWeight: "800" },
  text: { color: "#cbd5e1", fontSize: 14, lineHeight: 20 },
  actions: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  cta: { backgroundColor: C.orange, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 },
  ctaText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  skip: { color: "#94a3b8", fontWeight: "700", fontSize: 15 },
});
