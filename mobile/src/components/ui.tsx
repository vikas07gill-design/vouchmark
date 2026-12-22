import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { C } from "../lib/theme";

export function Screen({ children, refreshing, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.white }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.navy} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const body = <View style={s.card}>{children}</View>;
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>{body}</Pressable> : body;
}

/** "primary" is orange: use it once per screen, for the main action. Everything else is "ghost". */
export function Button({ title, onPress, busy, kind = "primary", disabled }: { title: string; onPress: () => void; busy?: boolean; kind?: "primary" | "ghost"; disabled?: boolean }) {
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, kind === "ghost" ? s.ghost : null, off ? { opacity: 0.5 } : null, pressed ? { opacity: 0.8 } : null]}
    >
      {busy ? <ActivityIndicator color={C.navy} /> : <Text style={s.btnText}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.muted} style={s.input} {...p} />
    </View>
  );
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={s.muted}>{children}</Text>;
export const Err = ({ msg }: { msg?: string }) => (msg ? <Text style={s.err}>{msg}</Text> : null);

export function Chip({ text, tone = "plain" }: { text: string; tone?: "plain" | "good" | "strong" }) {
  const bg = tone === "good" ? C.greenSoft : tone === "strong" ? C.navy : C.soft;
  const fg = tone === "good" ? C.green : tone === "strong" ? C.white : C.muted;
  return <Text style={[s.chip, { backgroundColor: bg, color: fg }]}>{text}</Text>;
}

export const Empty = ({ text }: { text: string }) => <Text style={[s.muted, { textAlign: "center", marginTop: 40 }]}>{text}</Text>;

export const Loading = () => <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.white }}><ActivityIndicator color={C.navy} size="large" /></View>;

const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 14, padding: 14, gap: 6, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.orange, borderRadius: 12, paddingVertical: 14, alignItems: "center", minHeight: 48, justifyContent: "center" },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.onNavy },
  btnText: { color: C.navy, fontWeight: "700", fontSize: 16 },
  label: { fontSize: 13, color: C.muted, fontWeight: "600" },
  input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: C.navy },
  h1: { fontSize: 24, fontWeight: "800", color: C.navy },
  h2: { fontSize: 17, fontWeight: "700", color: C.navy },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20 },
  err: { color: C.red, fontSize: 14 },
  chip: { alignSelf: "flex-start", fontSize: 12, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
});
