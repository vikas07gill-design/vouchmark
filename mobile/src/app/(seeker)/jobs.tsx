import { useCallback, useRef, useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { api } from "../../lib/api";
import { ago } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import type { Job } from "../../lib/types";
import { C } from "../../lib/theme";
import { Card, Chip, Empty, Err, Field, H2, Muted, Screen } from "../../components/ui";

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [q, setQ] = useState("");
  // Search runs when you press Search on the keyboard (not on every letter); only the latest answer is shown.
  const query = useRef("");
  query.current = q;
  const seq = useRef(0);
  const load = useCallback(async () => {
    const n = ++seq.current;
    const r = await api<{ jobs: Job[] }>(`/jobs?q=${encodeURIComponent(query.current)}`);
    if (n === seq.current) setJobs(r.jobs);
  }, []);
  const { refreshing, error, onRefresh } = useRefresh(load);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Field label="Search" value={q} onChangeText={setQ} onSubmitEditing={onRefresh} returnKeyType="search" placeholder="Role, company or skill" />
      <Err msg={error} />
      {jobs.map((j) => (
        <Card key={j.id} onPress={() => router.push({ pathname: "/job/[id]", params: { id: j.id } })}>
          <H2>{j.role}</H2>
          <Muted>{`${j.company} · ${j.city}`}</Muted>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {j.applied ? <Chip text={j.stage ?? "Applied"} tone="good" /> : null}
            {j.urgency === "Immediate" ? <Chip text="Hiring now" tone="strong" /> : null}
            {j.skills.slice(0, 3).map((s) => <Chip key={s} text={s} />)}
          </View>
          <Text style={{ color: C.muted, fontSize: 12 }}>{`Posted ${ago(j.createdAt)}`}</Text>
        </Card>
      ))}
      {!refreshing && !jobs.length && !error ? <Empty text="No jobs match yet. Pull down to refresh." /> : null}
    </Screen>
  );
}
