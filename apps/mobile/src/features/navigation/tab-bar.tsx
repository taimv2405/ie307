import type { TabsScreenOptions } from "expo-router/js-tabs";
import { PlatformPressable } from "expo-router/react-navigation";
import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export function tabIcon(icon: LucideIcon): TabsScreenOptions["tabBarIcon"] {
  return function TabIcon({ focused }) {
    return (
      <View
        className={cn(
          "h-8 w-16 items-center justify-center rounded-full",
          focused && "bg-primary-container",
        )}
      >
        <Icon
          as={icon}
          size={24}
          className={
            focused
              ? "text-primary-container-foreground"
              : "text-muted-foreground"
          }
        />
      </View>
    );
  };
}

export const renderTabLabel: TabsScreenOptions["tabBarLabel"] = ({
  focused,
  children,
}) => (
  <Text
    className={cn(
      "mt-1 text-center text-xs font-medium",
      focused ? "text-foreground" : "text-muted-foreground",
    )}
  >
    {children}
  </Text>
);

export const renderTabButton: TabsScreenOptions["tabBarButton"] = ({
  style,
  ...props
}) => (
  <PlatformPressable
    {...props}
    style={[style, { justifyContent: "center", minHeight: 48 }]}
  />
);
