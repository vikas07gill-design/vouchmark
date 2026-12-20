import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { C } from "../lib/theme";

export function Screen({ children, refreshing, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.orange} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const body = <View style={s.card}>{children}</View>;
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>{body}</Pressable> : body;
}

export function Button({ title, onPress, busy, kind = "primary", disabled }: { title: string; onPress: () => void; busy?: boolean; kind?: "primary" | "ghost"; disabled?: boolean }) {
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, kind === "ghost" ? s.ghost : null, off ? { opacity: 0.5 } : null, pressed ? { opacity: 0.8 } : null]}
    >
      {busy ? <ActivityIndicator color={kind === "ghost" ? C.navy : "#fff"} /> : <Text style={[s.btnText, kind === "ghost" && { color: C.navy }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#94a3b8" style={s.input} {...p} />
    </View>
  );
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={s.muted}>{children}</Text>;
export const Err = ({ msg }: { msg?: string }) => (msg ? <Text style={s.err}>{msg}</Text> : null);

export function Chip({ text, tone = "plain" }: { text: string; tone?: "plain" | "good" | "warn" }) {
  const bg = tone === "good" ? "#dcfce7" : tone === "warn" ? "#ffedd5" : "#f1f5f9";
  const fg = tone === "good" ? C.green : tone === "warn" ? "#c2410c" : C.muted;
  return <Text style={[s.chip, { backgroundColor: bg, color: fg }]}>{text}</Text>;
}

export const Empty = ({ text }: { text: string }) => <Text style={[s.muted, { textAlign: "center", marginTop: 40 }]}>{text}</Text>;

export const Loading = () => <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.orange} size="large" /></View>;

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, gap: 6, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.orange, borderRadius: 12, paddingVertical: 14, alignItems: "center", minHeight: 48, justifyContent: "center" },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.line },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  label: { fontSize: 13, color: C.muted, fontWeight: "600" },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: C.text },
  h1: { fontSize: 24, fontWeight: "800", color: C.text },
  h2: { fontSize: 17, fontWeight: "700", color: C.text },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20 },
  err: { color: C.red, fontSize: 14 },
  chip: { alignSelf: "flex-start", fontSize: 12, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
});
