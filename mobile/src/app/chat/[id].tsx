import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { act } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { ago, stageTone } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import { C } from "../../lib/theme";
import { Button, Chip, Err, Field, H2, Muted, Screen } from "../../components/ui";

/** One application: its stage and the messages between job seeker and employer. */
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, reload } = useAuth();
  const { refreshing, error, onRefresh } = useRefresh(reload);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const h = me?.view.hirings.find((x) => x.id === id);
  const mine = me?.role === "company" ? "company" : "candidate";
  if (!h) return <Screen><Muted>Not found.</Muted></Screen>;
  const other = mine === "company" ? me?.view.candidates.find((c) => c.id === h.candidateId)?.contact.fullName || "Job seeker" : h.company;

  const send = async () => {
    setErr(""); setBusy(true);
    try { await act("sendMessage", h.id, mine, text); setText(""); await reload(); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <H2>{`${h.role} · ${other}`}</H2>
      <Chip text={h.stage} tone={stageTone(h.stage)} />
      <Err msg={error} />
      {h.messages.map((m) => (
        <View key={m.id} style={{ alignSelf: m.from === mine ? "flex-end" : "flex-start", maxWidth: "85%", backgroundColor: m.from === mine ? C.navy : C.white, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ color: m.from === mine ? C.white : C.navy }}>{m.text}</Text>
          <Text style={{ color: m.from === mine ? C.onNavy : C.muted, fontSize: 11, marginTop: 2 }}>{ago(m.at)}</Text>
        </View>
      ))}
      {!h.messages.length ? <Muted>No messages yet.</Muted> : null}
      {h.stage === "Applied" ? <Muted>Phone numbers and emails in messages stay hidden until the employer unlocks the profile.</Muted> : null}
      <Field label="Message" value={text} onChangeText={setText} multiline placeholder="Write a message" />
      <Err msg={err} />
      <Button title="Send" onPress={send} busy={busy} disabled={!text.trim()} />
    </Screen>
  );
}
