import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type SettingsItemProps = {
  title: string;
  children: ReactNode;
};

export function SettingsItem({ title, children }: SettingsItemProps) {
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <Text className="font-bold">{title}</Text>
      {children}
    </View>
  );
}
