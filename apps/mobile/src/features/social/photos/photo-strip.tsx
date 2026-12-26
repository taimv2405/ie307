// Lucian UX/UI Prompt #432 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#432

import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import type { PickedPhoto } from "./picked-photo";

const SIZE = 76;

const dropIn = {
  from: { opacity: 0, transform: [{ translateY: -22 }, { scale: 0.7 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type PhotoStripProps = {
  photos: PickedPhoto[];
  onRemove: (photo: PickedPhoto) => void;
};

/** The chosen photos above the message field, until they are sent. */
export function PhotoStrip({ photos, onRemove }: PhotoStripProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();

  return (
    <ScrollView
      horizontal
      testID="photo-strip"
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-2 pb-2.5 pt-1.5"
      className="grow-0"
    >
      {photos.map((photo, index) => (
        <Animated.View
          key={photo.uri}
          style={{
            animationName: dropIn,
            animationDuration: ms(440),
            animationDelay: ms(index * 50),
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "both",
          }}
        >
          <View className="overflow-hidden rounded-2xl border border-outline bg-muted">
            <Image
              source={photo.uri}
              style={{ width: SIZE, height: SIZE }}
              contentFit="cover"
              accessible={false}
            />
          </View>
          <Pressable
            role="button"
            testID={`photo-remove-${index}`}
            aria-label={t("social.chat.photo.remove", { number: index + 1 })}
            hitSlop={8}
            onPress={() => onRemove(photo)}
            className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-black/60 active:opacity-70"
          >
            <Icon as={X} size={15} className="text-white" />
          </Pressable>
        </Animated.View>
      ))}
    </ScrollView>
  );
}
