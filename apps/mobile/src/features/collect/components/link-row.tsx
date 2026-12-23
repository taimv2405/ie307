import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text, TextClassContext } from "@/components/ui/text";

type LinkRowProps = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  testID?: string;
  onPress?: () => void;
};

export function LinkRow({
  icon,
  title,
  subtitle,
  testID,
  onPress,
}: LinkRowProps) {
  return (
    <Pressable
      role="button"
      aria-label={`${title}, ${subtitle}`}
      testID={testID}
      className="flex-row items-center gap-4 rounded-3xl border-2 border-outline bg-card px-5 py-4 active:opacity-80"
      onPress={onPress}
    >
      <TextClassContext.Provider value="text-card-foreground">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-container">
          <Icon
            as={icon}
            size={22}
            className="text-primary-container-foreground"
          />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-extrabold">{title}</Text>
          <Text className="text-sm text-muted-foreground">{subtitle}</Text>
        </View>
        <Icon as={ChevronRight} size={22} className="text-muted-foreground" />
      </TextClassContext.Provider>
    </Pressable>
  );
}
