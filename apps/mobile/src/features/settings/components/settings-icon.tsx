import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";

export function SettingsIcon({ icon }: { icon: LucideIcon }) {
  return (
    <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
      <Icon as={icon} size={18} className="text-primary-container-foreground" />
    </View>
  );
}
