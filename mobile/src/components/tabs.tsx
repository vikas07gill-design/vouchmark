import { Tabs } from "expo-router/js-tabs";
import { Text } from "react-native";
import { C } from "../lib/theme";

/** Bottom tab bar shared by the job seeker and employer sides. */
export function AppTabs({ tabs }: { tabs: { name: string; title: string; icon: string }[] }) {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.night },
        headerTintColor: C.white,
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: C.goldLight,
        tabBarStyle: { backgroundColor: C.night, borderTopColor: C.navy },
        tabBarLabelStyle: { fontWeight: "600" },
        tabBarInactiveTintColor: C.onNavy,
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>{t.icon}</Text> }}
        />
      ))}
    </Tabs>
  );
}
