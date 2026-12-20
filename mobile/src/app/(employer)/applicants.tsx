import { router } from "expo-router";
import { useAuth } from "../../lib/auth";
import { ago, stageTone } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import { Card, Chip, Empty, Err, H2, Muted, Screen } from "../../components/ui";

export default function Applicants() {
  const { me, reload } = useAuth();
  const { refreshing, error, onRefresh } = useRefresh(reload);
  const people = new Map((me?.view.candidates ?? []).map((c) => [c.id, c]));
  const list = [...(me?.view.hirings ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Err msg={error} />
      {list.map((h) => {
        const c = people.get(h.candidateId);
        return (
          <Card key={h.id} onPress={() => router.push({ pathname: "/chat/[id]", params: { id: h.id } })}>
            <H2>{c?.contact.fullName || "Job seeker"}</H2>
            <Muted>{`${h.role}${c ? ` · ${c.city} · ${c.experienceYears} yrs` : ""} · ${ago(h.updatedAt)}`}</Muted>
            <Chip text={h.stage} tone={stageTone(h.stage)} />
          </Card>
        );
      })}
      {!list.length ? <Empty text="No applicants yet." /> : null}
    </Screen>
  );
}
