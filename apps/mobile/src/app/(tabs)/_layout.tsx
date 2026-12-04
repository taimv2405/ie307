import { Tabs, type TabsScreenOptions } from "expo-router/js-tabs";
import { BookOpen, Languages, RefreshCcw, Settings } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  renderTabButton,
  renderTabLabel,
  tabIcon,
} from "@/features/navigation/tab-bar";
import { formatDueBadge, useDueCount } from "@/features/review/use-due-count";
import { THEME } from "@/lib/theme";

const TAB_BAR_MIN_HEIGHT = 80;

const HEADER_OPTIONS = Platform.select<TabsScreenOptions>({
  android: { headerTitleStyle: { fontSize: 20 } },
  default: {},
});

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const { bottom } = useSafeAreaInsets();
  const theme = THEME[colorScheme ?? "light"];
  const dueCount = useDueCount();

  return (
    <Tabs
      screenOptions={{
        ...HEADER_OPTIONS,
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
          title: t("nav.lessons"),
          tabBarButtonTestID: "tab-lessons",
          tabBarIcon: tabIcon(BookOpen),
        }}
      />
      <Tabs.Screen
        name="words"
        options={{
          title: t("nav.words"),
          tabBarButtonTestID: "tab-words",
          tabBarIcon: tabIcon(Languages),
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: t("nav.review"),
          tabBarButtonTestID: "tab-review",
          tabBarIcon: tabIcon(RefreshCcw),
          tabBarBadge: formatDueBadge(dueCount),
          tabBarBadgeStyle: {
            backgroundColor: theme.primary,
            color: theme.primaryForeground,
            fontSize: 11,
            fontWeight: "700",
            lineHeight: 16,
            height: undefined,
            minWidth: 16,
            borderRadius: 9999,
            top: -4,
            end: 4,
          },
          tabBarAccessibilityLabel:
            dueCount > 0 ? t("nav.reviewDue", { count: dueCount }) : undefined,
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
