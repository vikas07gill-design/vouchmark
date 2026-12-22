import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { useAuth } from "../lib/auth";
import { storySeen } from "../lib/store";
import { Loading } from "../components/ui";

/** Sends you to the right place: intro story (first open), login, sign-up, or your home tabs. */
export default function Gate() {
  const { ready, me } = useAuth();
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => { storySeen().then(setSeen, () => setSeen(true)); }, []);
  if (!ready || seen === null) return <Loading />;
  if (!me) return <Redirect href={seen ? "/login" : "/story"} />;
  if (me.signupPending) return <Redirect href="/signup" />;
  return <Redirect href={me.role === "company" ? "/posts" : "/jobs"} />;
}
