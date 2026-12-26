import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { SettingsIcon } from "./settings-icon";

type SettingsLinkProps = {
  icon: LucideIcon;
  title: string;
  hint?: string;
  testID: string;
  onPress: () => void;
};

/** A row that opens something. */
export function SettingsLink({
  icon,
  title,
  hint,
  testID,
  onPress,
}: SettingsLinkProps) {
  return (
    <Pressable
      role="button"
      testID={testID}
      onPress={onPress}
      className="flex-row items-center gap-3 py-4 active:opacity-75"
    >
      <SettingsIcon icon={icon} />
      <View className="min-w-0 flex-1">
        <Text className="font-bold">{title}</Text>
        {hint && <Text className="text-xs text-muted-foreground">{hint}</Text>}
      </View>
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}
