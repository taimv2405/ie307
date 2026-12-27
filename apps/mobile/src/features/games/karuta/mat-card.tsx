import type { KarutaCard } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { CardFace } from "./card-face";
import { useKarutaColors } from "./karuta-colors";
import type { Spot } from "./mat-layout";

export type Flick = { cardId: number; x: number; y: number };
export type CardTone = "plain" | "right" | "wrong" | "arrived" | "choice";

const SPIN = 210;

const shake = {
  "0%": { transform: [{ translateX: 0 }, { rotate: "0deg" }] },
  "20%": { transform: [{ translateX: -9 }, { rotate: "-5deg" }] },
  "45%": { transform: [{ translateX: 8 }, { rotate: "4deg" }] },
  "70%": { transform: [{ translateX: -5 }, { rotate: "-2deg" }] },
  "100%": { transform: [{ translateX: 0 }, { rotate: "0deg" }] },
};
const lift = {
  "0%": { transform: [{ scale: 1 }] },
  "50%": { transform: [{ scale: 1.09 }] },
  "100%": { transform: [{ scale: 1 }] },
};
const breathe = {
  "0%": { transform: [{ translateY: 0 }] },
  "50%": { transform: [{ translateY: -4 }] },
  "100%": { transform: [{ translateY: 0 }] },
};
const snatchTo = (y: number, turn: string) => ({
  "0%": { opacity: 1, transform: [{ translateY: 0 }, { rotate: "0deg" }] },
  "25%": {
    opacity: 1,
    transform: [{ translateY: -y * 0.04 }, { rotate: "0deg" }],
  },
  "100%": { opacity: 0, transform: [{ translateY: y }, { rotate: turn }] },
});
const SNATCH_UP = snatchTo(-420, "-160deg");
const SNATCH_DOWN = snatchTo(420, "160deg");

type MatCardProps = {
  card: KarutaCard;
  spot: Spot;
  isMine: boolean;
  partnerName: string;
  tone: CardTone;
  isNew: boolean;
  isRuledOut: boolean;
  takenBy: "me" | "rival" | null;
  isFlickedAway: boolean;
  flick: SharedValue<Flick | null>;
  progress: SharedValue<number>;
  onActivate: (() => void) | null;
};

export function MatCard({
  card,
  spot,
  isMine,
  partnerName,
  tone,
  isNew,
  isRuledOut,
  takenBy,
  isFlickedAway,
  flick,
  progress,
  onActivate,
}: MatCardProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useKarutaColors();
  const { id, verb, verbReading } = card;

  const flickStyle = useAnimatedStyle(() => {
    const now = flick.get();
    if (now?.cardId !== id) {
      return { opacity: 1, transform: [] };
    }
    const share = progress.get();
    return {
      opacity: 1 - Math.max(0, share - 0.55) / 0.45,
      transform: [
        { translateX: now.x * share },
        { translateY: now.y * share },
        { rotate: `${Math.sign(now.x || 1) * SPIN * share}deg` },
        { scale: 1 + 0.12 * Math.sin(Math.min(1, share * 1.6) * Math.PI) },
      ],
    };
  });

  const edge = {
    plain: undefined,
    right: colors.glow,
    wrong: colors.crimson,
    arrived: colors.glow,
    choice: colors.crimson,
  }[tone];
  const isLeaving = takenBy !== null && !isFlickedAway;
  const motion = isLeaving
    ? { name: takenBy === "me" ? SNATCH_DOWN : SNATCH_UP, ms: 620, times: 1 }
    : tone === "wrong"
      ? { name: shake, ms: 460, times: 1 }
      : tone === "right" || tone === "arrived"
        ? { name: lift, ms: 520, times: 1 }
        : tone === "choice"
          ? { name: breathe, ms: 1_100, times: "infinite" as const }
          : null;
  if (isFlickedAway && takenBy !== null) return null;

  return (
    <Animated.View
      testID={`karuta-card-${id}`}
      accessible
      role="button"
      aria-label={
        isMine
          ? t("games.karuta.card.mine", { verb: verbReading })
          : t("games.karuta.card.theirs", {
              verb: verbReading,
              name: partnerName,
            })
      }
      aria-disabled={onActivate === null}
      accessibilityActions={onActivate ? [{ name: "activate" }] : undefined}
      onAccessibilityAction={onActivate ?? undefined}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: spot.width,
        height: spot.height,
        zIndex: isLeaving || tone !== "plain" ? 2 : 1,
        transform: [{ translateX: spot.x }, { translateY: spot.y }],
        transitionProperty: ["transform", "width", "height"],
        transitionDuration: ms(520),
        transitionTimingFunction: LUCIAN_EASE,
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, flickStyle]}>
        <Animated.View
          key={isLeaving ? "leaving" : tone}
          style={{
            flex: 1,
            animationName: motion && ms(1) > 0 ? motion.name : undefined,
            animationDuration: motion ? ms(motion.ms) : 0,
            animationIterationCount: motion?.times,
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "both",
            opacity: isLeaving && ms(1) === 0 ? 0 : isRuledOut ? 0.4 : 1,
          }}
        >
          <CardFace
            verb={verb}
            verbReading={verbReading}
            width={spot.width}
            height={spot.height}
            back={isMine ? colors.cardBack : colors.border}
            edge={edge}
          />
          {isNew && (
            <View
              testID={`karuta-new-${id}`}
              className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2"
              style={{
                backgroundColor: colors.crimson,
                borderColor: colors.card,
              }}
            />
          )}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
