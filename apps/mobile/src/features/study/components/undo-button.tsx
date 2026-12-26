import { Undo2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

export function UndoButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    // Taller than the row it sits in, to be easy to hit.
    <Pressable
      role="button"
      testID="study-undo"
      onPress={onPress}
      className="-my-2.5 h-11 justify-center active:opacity-70"
    >
      <View className="h-6 flex-row items-center gap-1 rounded-full bg-primary-container px-2">
        <Icon
          as={Undo2}
          size={14}
          strokeWidth={3}
          className="text-primary-container-foreground"
        />
        <Text
          maxFontSizeMultiplier={1.2}
          className="text-xs font-extrabold text-primary-container-foreground"
        >
          {t("study.undo")}
        </Text>
      </View>
    </Pressable>
  );
}
