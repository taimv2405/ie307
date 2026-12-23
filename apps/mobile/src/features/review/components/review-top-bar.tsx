import { X } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type ReviewTopBarProps = {
  done: number;
  total: number;
  onClose: () => void;
};

export function ReviewTopBar({ done, total, onClose }: ReviewTopBarProps) {
  const { t } = useTranslation();
  const ratio = total === 0 ? 0 : done / total;
  const progress = useSharedValue(ratio);

  useEffect(() => {
    progress.value = withTiming(ratio, { duration: 300 });
  }, [progress, ratio]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View className="flex-row items-center gap-3 px-2 py-1">
      <Pressable
        role="button"
        aria-label={t("review.close")}
        testID="review-close"
        className="h-12 w-12 items-center justify-center rounded-full active:bg-muted"
        onPress={onClose}
      >
        <Icon as={X} size={26} className="text-muted-foreground" />
      </Pressable>
      <View
        role="progressbar"
        aria-label={t("review.progress", { done, total })}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="h-3.5 flex-1 overflow-hidden rounded-full bg-primary-container"
      >
        <Animated.View style={[{ height: "100%" }, fillStyle]}>
          <View className="h-full rounded-full bg-primary" />
        </Animated.View>
      </View>
      <Text className="min-w-12 pr-2 text-right font-bold text-muted-foreground">
        {done}/{total}
      </Text>
    </View>
  );
}
