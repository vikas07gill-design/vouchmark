import { AppTabs } from "../../components/tabs";

export default function EmployerTabs() {
  return <AppTabs tabs={[{ name: "posts", title: "My job posts", icon: "▤" }, { name: "applicants", title: "Applicants", icon: "☺" }, { name: "account", title: "Account", icon: "⚙" }]} />;
}
