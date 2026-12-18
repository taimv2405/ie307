import { Tabs } from "expo-router/js-tabs";
import { BookOpen, MapPin, Settings, TreePalm } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  renderTabButton,
  renderTabLabel,
  tabIcon,
} from "@/features/navigation/tab-bar";

const TAB_BAR_MIN_HEIGHT = 80;

export default function TabsLayout() {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: "below-icon",
        tabBarLabel: renderTabLabel,
        tabBarButton: renderTabButton,
        tabBarIconStyle: { width: 64, height: 32 },
        tabBarStyle: {
          height: "auto",
          minHeight: TAB_BAR_MIN_HEIGHT + bottom,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.collect"),
          tabBarButtonTestID: "tab-collect",
          tabBarIcon: tabIcon(BookOpen),
        }}
      />
      <Tabs.Screen
        name="situations"
        options={{
          title: t("nav.situations"),
          tabBarButtonTestID: "tab-situations",
          tabBarIcon: tabIcon(MapPin),
        }}
      />
      <Tabs.Screen
        name="vocab-island"
        options={{
          title: t("nav.vocabIsland"),
          tabBarButtonTestID: "tab-vocab-island",
          tabBarIcon: tabIcon(TreePalm),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("nav.settings"),
          tabBarButtonTestID: "tab-settings",
          tabBarIcon: tabIcon(Settings),
        }}
      />
    </Tabs>
  );
}
