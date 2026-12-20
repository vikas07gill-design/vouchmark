import { Linking } from "react-native";
import { API_URL } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { ago } from "../../lib/format";
import { useRefresh } from "../../lib/useRefresh";
import { Button, Card, Chip, Empty, Err, H2, Muted, Screen } from "../../components/ui";

export default function Posts() {
  const { me, reload } = useAuth();
  const { refreshing, error, onRefresh } = useRefresh(reload);
  const co = me?.view.companies[0];
  const posts = [...(me?.view.requirements ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (rid: string) => (me?.view.hirings ?? []).filter((h) => h.requirementId === rid).length;
  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Err msg={error} />
      {co && !co.approved ? <Card><Chip text="Awaiting approval" tone="warn" /><Muted>Our team checks new employers. You can post jobs once approved.</Muted></Card> : null}
      {posts.map((r) => (
        <Card key={r.id}>
          <H2>{r.role}</H2>
          <Muted>{`${r.city} · ${r.openings} opening${r.openings === 1 ? "" : "s"} · posted ${ago(r.createdAt)}`}</Muted>
          <Chip text={`${count(r.id)} applicant${count(r.id) === 1 ? "" : "s"}`} tone={count(r.id) ? "good" : "plain"} />
        </Card>
      ))}
      {!posts.length ? <Empty text="No job posts yet." /> : null}
      <Button title="Post a job on the website" kind="ghost" onPress={() => Linking.openURL(`${API_URL}/employer/post`)} />
    </Screen>
  );
}
