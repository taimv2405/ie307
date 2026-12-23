import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type SettingsRowProps = {
  title: string;
  /** The current choice, spelled out in full. */
  value: string;
  children: ReactNode;
};

export function SettingsRow({ title, value, children }: SettingsRowProps) {
  return (
    <View className="flex-row items-center gap-4 py-4">
      <View className="flex-1 gap-0.5">
        <Text className="font-bold">{title}</Text>
        <Text className="text-sm text-muted-foreground">{value}</Text>
      </View>
      {children}
    </View>
  );
}
