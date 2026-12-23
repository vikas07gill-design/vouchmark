import { Linking } from "react-native";
import { router } from "expo-router";
import { API_URL } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { Button, Card, Chip, H1, Muted, Screen } from "../../components/ui";

export default function Account() {
  const { me, logout } = useAuth();
  const co = me?.view.companies[0];
  if (!co) return <Screen><Muted>Loading…</Muted></Screen>;
  const planOn = !!co.subscription && co.subscription.end >= new Date().toISOString().slice(0, 10);
  return (
    <Screen>
      <H1>{co.name}</H1>
      <Muted>{`${co.city} · ${co.contactName}`}</Muted>
      <Chip text={co.approved ? "Approved" : "Awaiting approval"} tone={co.approved ? "good" : "plain"} />
      <Card>
        <Muted>{`Email: ${co.email}`}</Muted>
        <Muted>{`Mobile: ${co.phone}`}</Muted>
        <Muted>{planOn ? `Plan active till ${co.subscription!.end}` : "No active plan"}</Muted>
      </Card>
      <Button title="Plans and billing on the website" kind="ghost" onPress={() => Linking.openURL(`${API_URL}/employer/billing-and-unlocks`)} />
      <Button title="Log out" kind="ghost" onPress={async () => { await logout(); router.replace("/login"); }} />
    </Screen>
  );
}
