import { Redirect } from "expo-router";
import { useAuth } from "../lib/auth";
import { Loading } from "../components/ui";

/** Sends you to the right place: login, sign-up, or your home tabs. */
export default function Gate() {
  const { ready, me } = useAuth();
  if (!ready) return <Loading />;
  if (!me) return <Redirect href="/login" />;
  if (me.signupPending) return <Redirect href="/signup" />;
  return <Redirect href={me.role === "company" ? "/posts" : "/jobs"} />;
}
