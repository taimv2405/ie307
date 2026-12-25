import type { MaryHaunting } from "@ie307/contracts";
import { Image } from "expo-image";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Vibration, View } from "react-native";
import Animated, {
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { playEffect } from "@/lib/mary/mary-sounds";

const SILENCE_MS = 650;
const SCARE_MS = 2_000;
const HUG_MS = 2_600;
const LUNGE = cubicBezier(0.1, 0.9, 0.2, 1);
const JUMP = cubicBezier(0.3, 1.4, 0.5, 1);

const lunge = {
  "0%": { transform: [{ scale: 0.4 }, { rotate: "-7deg" }], opacity: 0 },
  "12%": { transform: [{ scale: 1.25 }, { rotate: "-7deg" }], opacity: 1 },
  "18%": { transform: [{ scale: 1.32 }, { rotate: "-4deg" }], opacity: 1 },
  "24%": { transform: [{ scale: 1.3 }, { rotate: "-9deg" }], opacity: 1 },
  "30%": { transform: [{ scale: 1.36 }, { rotate: "-5deg" }], opacity: 1 },
  "80%": { transform: [{ scale: 1.55 }, { rotate: "-7deg" }], opacity: 1 },
  "100%": { transform: [{ scale: 1.7 }, { rotate: "-7deg" }], opacity: 0 },
};
const emerge = { from: { opacity: 0 }, to: { opacity: 1 } };
const jump = {
  "0%": { transform: [{ translateY: 420 }, { scale: 0.5 }] },
  "100%": { transform: [{ translateY: 0 }, { scale: 1 }] },
};

type ScareProps = { haunting: MaryHaunting; onEnd: () => void };

export function Scare({ haunting, onEnd }: ScareProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const [isShown, setIsShown] = useState(false);
  const end = useEffectEvent(onEnd);
  const isGhost = haunting === "ghost";

  useEffect(() => {
    let stop: (() => void) | undefined;
    const silence = isGhost ? SILENCE_MS : 0;
    const start = setTimeout(() => {
      setIsShown(true);
      stop = playEffect(isGhost ? "scare" : "meow");
      Vibration.vibrate(isGhost ? 600 : 80);
    }, silence);
    const finish = setTimeout(
      () => end(),
      silence + (isGhost ? SCARE_MS : HUG_MS),
    );
    return () => {
      clearTimeout(start);
      clearTimeout(finish);
      Vibration.cancel();
      stop?.();
    };
  }, [isGhost]);

  return (
    <Pressable
      testID="mary-scare"
      aria-label={t(`mary.scare.${haunting}`)}
      accessibilityLiveRegion="assertive"
      onPress={onEnd}
      className="flex-1 items-center justify-center overflow-hidden"
      style={{ backgroundColor: isGhost ? "#000" : "#2A1520" }}
    >
      {isShown && isGhost && (
        <Animated.View
          style={{
            width: "100%",
            height: "100%",
            animationName: isStill ? emerge : lunge,
            animationDuration: isStill ? 300 : SCARE_MS,
            animationTimingFunction: LUNGE,
            animationFillMode: "both",
          }}
        >
          <Image
            source={require("../../../../assets/images/mary/doll-face.webp")}
            style={{ flex: 1 }}
            contentFit="cover"
            accessible={false}
          />
        </Animated.View>
      )}
      {isShown && !isGhost && (
        <View className="items-center gap-6 px-8">
          <Animated.View
            style={{
              animationName: isStill ? emerge : jump,
              animationDuration: 700,
              animationTimingFunction: JUMP,
              animationFillMode: "both",
            }}
          >
            <Image
              source={require("../../../../assets/images/mary/cat-love.webp")}
              style={{ width: 230, height: 230 }}
              contentFit="contain"
              accessible={false}
            />
          </Animated.View>
          <Text className="text-center text-2xl font-black leading-8">
            {t("mary.scare.cat")}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
