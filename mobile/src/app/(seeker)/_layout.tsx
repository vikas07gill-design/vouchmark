import { AppTabs } from "../../components/tabs";

export default function SeekerTabs() {
  return <AppTabs tabs={[{ name: "jobs", title: "Jobs", icon: "⌕" }, { name: "applications", title: "My applications", icon: "✓" }, { name: "profile", title: "Profile", icon: "☺" }]} />;
}
