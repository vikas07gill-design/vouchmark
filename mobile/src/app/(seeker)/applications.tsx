import { router } from "expo-router";
import { useAuth } from "../../lib/auth";
import { ago, rupees, stageTone } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import { Card, Chip, Empty, Err, H2, Muted, Screen } from "../../components/ui";

export default function Applications() {
  const { me, reload } = useAuth();
  const { refreshing, error, onRefresh } = useRefresh(reload);
  const list = [...(me?.view.hirings ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Err msg={error} />
      {list.map((h) => (
        <Card key={h.id} onPress={() => router.push({ pathname: "/chat/[id]", params: { id: h.id } })}>
          <H2>{h.role}</H2>
          <Muted>{`${h.company} · updated ${ago(h.updatedAt)}`}</Muted>
          <Chip text={h.stage} tone={stageTone(h.stage)} />
          {h.offer ? <Muted>{`Offer: ${rupees(h.offer.monthlySalary)}/month, joining ${h.offer.joiningDate}`}</Muted> : null}
          {h.messages.length ? <Muted>{`${h.messages.length} message${h.messages.length === 1 ? "" : "s"}`}</Muted> : null}
        </Card>
      ))}
      {!list.length ? <Empty text="You haven't applied to any job yet." /> : null}
    </Screen>
  );
}
