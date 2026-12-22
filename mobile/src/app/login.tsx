import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { C } from "../lib/theme";
import { Button, Err, Field, Muted, Screen } from "../components/ui";

export default function Login() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [side, setSide] = useState<"job" | "hire">("job");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setErr(""); setBusy(true);
    try {
      const r = await api<{ sent: boolean; demoCode?: string }>("/auth/code", { email: email.trim() });
      setNote(r.sent ? `We sent a 6-digit code to ${email.trim()}.` : `Test mode: your code is ${r.demoCode}`);
      setStep("code");
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  const verify = async () => {
    setErr(""); setBusy(true);
    try {
      await login(email.trim(), code.trim(), side);
      router.replace("/");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.navy }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[s.top, { paddingTop: insets.top + 32 }]}>
        <View style={s.logo}><Text style={s.logoText}>Cc</Text></View>
        <Text style={s.brand}>CareerChinta</Text>
        <Text style={s.tag}>Career ki chinta khatam</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push("/story")} hitSlop={8} style={s.storyBtn}>
          <Text style={s.storyText}>▶  See your job journey</Text>
        </Pressable>
      </View>
      <View style={s.sheet}>
        <Screen>
          <View style={s.tabs}>
            {(["job", "hire"] as const).map((k) => (
              <Pressable key={k} onPress={() => setSide(k)} style={[s.tab, side === k && s.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: side === k }}>
                <Text style={[s.tabText, side === k && { color: "#fff" }]}>{k === "job" ? "Job seeker" : "Employer"}</Text>
              </Pressable>
            ))}
          </View>
          {step === "email" ? (
            <>
              <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              <Err msg={err} />
              <Button title="Send login code" onPress={send} busy={busy} disabled={!email.includes("@")} />
              <Muted>No password needed. We email you a code each time you log in.</Muted>
            </>
          ) : (
            <>
              <Muted>{note}</Muted>
              <Field label="Login code" value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />
              <Err msg={err} />
              <Button title="Log in" onPress={verify} busy={busy} disabled={code.trim().length !== 6} />
              <Button title="Use a different email" kind="ghost" onPress={() => { setStep("email"); setCode(""); setErr(""); }} />
            </>
          )}
        </Screen>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  top: { alignItems: "center", paddingBottom: 28, gap: 6 },
  logo: { width: 64, height: 64, borderRadius: 16, backgroundColor: C.orange, alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 28, fontWeight: "900" },
  brand: { color: "#fff", fontSize: 26, fontWeight: "800" },
  tag: { color: C.amber, fontSize: 14 },
  storyBtn: { marginTop: 8, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "#475569" },
  storyText: { color: "#e2e8f0", fontSize: 13, fontWeight: "700" },
  sheet: { flex: 1, backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden", paddingTop: 8 },
  tabs: { flexDirection: "row", backgroundColor: "#e2e8f0", borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  tabOn: { backgroundColor: C.navy },
  tabText: { fontWeight: "700", color: C.muted },
});
