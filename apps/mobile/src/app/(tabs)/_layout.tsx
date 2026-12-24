import { Tabs } from "expo-router/js-tabs";
import {
  BookMarked,
  CalendarCheck,
  GraduationCap,
  Settings,
  Users,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  TAB_BAR_MIN_HEIGHT,
  TabBarNotch,
  TabButton,
} from "@/features/navigation/tab-bar";

const TABS = [
  { route: "index", key: "today", icon: CalendarCheck },
  { route: "match", key: "match", icon: Users },
  { route: "exam", key: "exam", icon: GraduationCap },
  { route: "study", key: "study", icon: BookMarked },
  { route: "settings", key: "settings", icon: Settings },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: "below-icon",
        tabBarStyle: {
          height: "auto",
          minHeight: TAB_BAR_MIN_HEIGHT + bottom,
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
    >
      {TABS.map(({ route, key, icon }, index) => (
        <Tabs.Screen
          key={route}
          name={route}
          options={{
            title: t(`nav.${key}`),
            tabBarButtonTestID: `tab-${key}`,
            tabBarBackground: () => (
              <TabBarNotch index={index} count={TABS.length} />
            ),
            tabBarButton: ({ children: _children, ...props }) => (
              <TabButton {...props} icon={icon} label={t(`nav.${key}`)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
