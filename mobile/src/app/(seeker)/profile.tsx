import { Linking } from "react-native";
import { router } from "expo-router";
import { API_URL } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { rupees } from "../../lib/format";
import { Button, Card, Chip, H1, Muted, Screen } from "../../components/ui";

export default function Profile() {
  const { me, logout } = useAuth();
  const c = me?.view.candidates[0];
  if (!c) return <Screen><Muted>Loading…</Muted></Screen>;
  // Same link format as the website (src/lib/format.ts).
  const slug = c.contact.fullName.toLowerCase().split(" ")[0].replace(/[^a-z]/g, "");
  return (
    <Screen>
      <H1>{c.contact.fullName}</H1>
      <Muted>{`${c.role} · ${c.city} · ${c.experienceYears} yrs`}</Muted>
      <Chip text={c.status === "Tested" ? "Verified profile" : "Not verified yet"} tone={c.status === "Tested" ? "good" : "plain"} />
      <Card>
        <Muted>{`Email: ${c.contact.email}`}</Muted>
        <Muted>{`Mobile: ${c.contact.phone}`}</Muted>
        {c.expectedSalary ? <Muted>{`Expected in-hand: ${rupees(c.expectedSalary)}/month`}</Muted> : null}
      </Card>
      {c.shareCode ? <Button title="Open my resume link" kind="ghost" onPress={() => Linking.openURL(`${API_URL}/r/${slug}-${c.shareCode}`)} /> : null}
      <Button title="Edit resume on the website" kind="ghost" onPress={() => Linking.openURL(`${API_URL}/candidate/resume`)} />
      <Button title="Log out" kind="ghost" onPress={async () => { await logout(); router.replace("/login"); }} />
    </Screen>
  );
}
