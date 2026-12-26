// Lucian UX/UI Prompt #353 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#353

import type { ClimbWish, ClimbWishesResponse } from "@ie307/contracts";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { WishStrip } from "./wish-strip";

const LETTER = 13.5;
const swing = {
  from: { transform: [{ rotate: "-2.2deg" }] },
  to: { transform: [{ rotate: "2.2deg" }] },
};

type WishRowProps = {
  data: ClimbWishesResponse | undefined;
  onOpen: (wish: ClimbWish) => void;
  onWrite: () => void;
};

/** The learner's own wish first, then what others hung up before. */
export function WishRow({ data, onOpen, onWrite }: WishRowProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  if (!data) return null;
  const wishes = [...(data.mine ? [data.mine] : []), ...data.wishes];

  return (
    <ScrollView
      horizontal
      testID="wish-row"
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-3.5 px-5 pb-4"
    >
      {!data.mine && (
        <Pressable
          role="button"
          testID="wish-write"
          onPress={onWrite}
          className="items-center active:opacity-75"
        >
          <View
            style={{ width: 2, height: 15, backgroundColor: "#ffffffb3" }}
          />
          <View
            className="w-14 items-center justify-center gap-2 rounded border-2 border-dashed border-white/80 px-1"
            style={{ height: LETTER * (8 * 1.12 + 1.3) }}
          >
            <Icon as={Plus} size={20} color="#ffffff" />
            <Text className="text-center text-xs font-extrabold leading-4 text-white">
              {t("climb.wishes.write")}
            </Text>
          </View>
        </Pressable>
      )}
      {wishes.map((wish, index) => (
        <Pressable
          key={wish.id}
          role="button"
          testID={`wish-${wish.id}`}
          aria-label={`${wish === data.mine ? t("climb.wishes.mine") : t("climb.wishes.by", { name: wish.author.name })}: ${wish.text}`}
          onPress={() => onOpen(wish)}
          className="active:opacity-80"
        >
          <Animated.View
            style={{
              transformOrigin: "top",
              ...(!isStill && {
                animationName: swing,
                animationDuration: 2600 + (index % 4) * 350,
                animationDelay: -index * 420,
                animationIterationCount: "infinite",
                animationDirection: "alternate",
                animationTimingFunction: "ease-in-out",
              }),
            }}
          >
            <WishStrip text={wish.text} color={wish.color} size={LETTER} />
          </Animated.View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
