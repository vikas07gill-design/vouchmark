import { useCallback, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { act, api } from "../../lib/api";
import { ago } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import type { Job } from "../../lib/types";
import { Button, Card, Chip, Err, H1, Muted, Screen } from "../../components/ui";

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [job, setJob] = useState<Job | undefined>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => setJob((await api<{ jobs: Job[] }>("/jobs")).jobs.find((j) => j.id === id)), [id]);
  const { refreshing, error, onRefresh } = useRefresh(load);

  const apply = async () => {
    setErr(""); setBusy(true);
    try { await act("applyToJob", id); await load(); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  if (!job) return <Screen refreshing={refreshing} onRefresh={onRefresh}><Err msg={error} />{!refreshing ? <Muted>This job is no longer open.</Muted> : null}</Screen>;
  const points = (job.details ?? "").split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <H1>{job.role}</H1>
      <Muted>{`${job.company} · ${job.city} · ${job.openings} opening${job.openings === 1 ? "" : "s"} · posted ${ago(job.createdAt)}`}</Muted>
      {job.skills.length ? <Card><Muted>Skills</Muted><Text>{job.skills.join(", ")}</Text></Card> : null}
      {points.length ? <Card><Muted>What you will do</Muted>{points.map((p, i) => <Text key={i}>{`•  ${p}`}</Text>)}</Card> : null}
      <Err msg={err} />
      {job.applied ? (
        <>
          <Chip text={`Applied · ${job.stage ?? "Applied"}`} tone="good" />
          <Button title="See my applications" kind="ghost" onPress={() => router.push("/applications")} />
        </>
      ) : (
        <Button title="Apply now" onPress={apply} busy={busy} />
      )}
      <Muted>The employer sees your resume. Your phone and email stay hidden until they unlock your profile.</Muted>
    </Screen>
  );
}
