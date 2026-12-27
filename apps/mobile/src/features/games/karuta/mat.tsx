import type { KarutaCard, KarutaOutcome } from "@ie307/contracts";
import { type ReactNode, useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import {
  Easing,
  type SharedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useMotionMs } from "@/lib/motion";

import { type CardTone, type Flick, MatCard } from "./mat-card";
import { findCard, layOutMat } from "./mat-layout";
import { BORDER_WIDTH, Tatami } from "./tatami";

const STRIP_HEIGHT = 128;
const LARGEST_SCALE = 1.35;
const EDGE = 6;
const FLY_MS = 430;
const FLY_DISTANCE = 330;
const SWIPE_SPEED = 260;
const COME_BACK = { damping: 15, stiffness: 190 };

export type MatMode = "off" | "look" | "touch" | "send";

type MatProps = {
  cards: KarutaCard[];
  myUserId: number;
  partnerName: string;
  mode: MatMode;
  turn: number;
  startedAt: SharedValue<number>;
  outcome: KarutaOutcome | null;
  arrivedIds: number[];
  newIds: number[];
  nearIds: number[];
  lookedId: number | null;
  away: { turn: number; cardId: number } | null;
  onTouch: (cardId: number, reactionMs: number) => void;
  onPress: (cardId: number) => void;
  children: ReactNode;
};

export function Mat({
  cards,
  myUserId,
  partnerName,
  mode,
  turn,
  startedAt,
  outcome,
  arrivedIds,
  newIds,
  nearIds,
  lookedId,
  away,
  onTouch,
  onPress,
  children,
}: MatProps) {
  const ms = useMotionMs();
  const { fontScale } = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const flick = useSharedValue<Flick | null>(null);
  const progress = useSharedValue(0);
  const isLocked = useSharedValue(false);
  const flyMs = ms(FLY_MS);

  const stripHeight = Math.round(
    STRIP_HEIGHT * Math.min(LARGEST_SCALE, Math.max(1, fontScale)),
  );
  const layout = size && layOutMat(cards, myUserId, { ...size, stripHeight });
  const spots = layout
    ? cards.flatMap(({ id, ownerId }) =>
        nearIds.includes(id) || (mode === "send" && ownerId !== myUserId)
          ? []
          : [{ id, spot: layout.spots.get(id)! }],
      )
    : [];

  useEffect(() => {
    isLocked.set(false);
    flick.set(null);
    progress.set(0);
  }, [turn, isLocked, flick, progress]);

  const isAway = away?.turn === turn;
  const isGone =
    outcome !== null &&
    outcome.takenById !== null &&
    outcome.cardId === away?.cardId;
  const isBack = !isAway || (outcome !== null && !isGone);
  useEffect(() => {
    if (!isBack) return;
    isLocked.set(false);
    progress.set(withSpring(0, COME_BACK));
  }, [isBack, progress, isLocked]);

  const gesture = usePanGesture({
    minDistance: 0,
    enabled: mode !== "off",
    onBegin: ({ x, y }) => {
      "worklet";
      const cardId = findCard(spots, x, y);
      if (cardId === null) return;
      if (mode !== "touch") {
        scheduleOnRN(onPress, cardId);
        return;
      }
      if (startedAt.get() <= 0 || isLocked.get()) return;
      const reactionMs = Date.now() - startedAt.get();
      isLocked.set(true);
      const { spot } = spots.find(({ id }) => id === cardId)!;
      const side = spot.x + spot.width / 2 - x >= 0 ? 1 : -1;
      flick.set({ cardId, x: side * FLY_DISTANCE * 0.7, y: -FLY_DISTANCE });
      progress.set(0);
      progress.set(
        withTiming(1, { duration: flyMs, easing: Easing.out(Easing.quad) }),
      );
      scheduleOnRN(onTouch, cardId, Math.round(reactionMs));
    },
    onUpdate: ({ velocityX, velocityY }) => {
      "worklet";
      const now = flick.get();
      const speed = Math.hypot(velocityX, velocityY);
      if (!now || speed < SWIPE_SPEED || progress.get() > 0.3) return;
      flick.set({
        cardId: now.cardId,
        x: (velocityX / speed) * FLY_DISTANCE,
        y: (velocityY / speed) * FLY_DISTANCE,
      });
    },
  });

  function getTone({ id, ownerId }: KarutaCard): CardTone {
    if (outcome) {
      const isWrong = outcome.touches.some(
        (touch) =>
          touch.cardId === id && outcome.faultIds.includes(touch.playerId),
      );
      if (isWrong) return "wrong";
      return outcome.cardId === id && outcome.takenById === null
        ? "right"
        : "plain";
    }
    if (mode === "send" && ownerId === myUserId) return "choice";
    if (lookedId === id) return "right";
    return arrivedIds.includes(id) ? "arrived" : "plain";
  }

  function activate(card: KarutaCard) {
    if (nearIds.includes(card.id)) return null;
    if (mode === "touch") {
      return () => {
        const began = startedAt.get();
        if (began > 0) onTouch(card.id, Date.now() - began);
      };
    }
    const canPress =
      mode === "look" || (mode === "send" && card.ownerId === myUserId);
    return canPress ? () => onPress(card.id) : null;
  }

  return (
    <View className="flex-1">
      <Tatami />
      <GestureDetector gesture={gesture}>
        <View
          testID="karuta-mat"
          collapsable={false}
          className="flex-1"
          style={{
            marginHorizontal: BORDER_WIDTH + EDGE,
            marginVertical: EDGE,
          }}
          onLayout={({ nativeEvent: { layout: box } }) =>
            setSize({ width: box.width, height: box.height })
          }
        >
          {layout &&
            cards.map((card) => {
              const isTaken =
                outcome !== null &&
                outcome.takenById !== null &&
                outcome.cardId === card.id;
              return (
                <MatCard
                  key={card.id}
                  card={card}
                  spot={layout.spots.get(card.id)!}
                  isMine={card.ownerId === myUserId}
                  partnerName={partnerName}
                  tone={getTone(card)}
                  isRuledOut={nearIds.includes(card.id)}
                  isNew={newIds.includes(card.id)}
                  takenBy={
                    isTaken
                      ? outcome.takenById === myUserId
                        ? "me"
                        : "rival"
                      : null
                  }
                  isFlickedAway={isAway && away.cardId === card.id}
                  flick={flick}
                  progress={progress}
                  onActivate={activate(card)}
                />
              );
            })}
          {layout && (
            <View
              style={{
                position: "absolute",
                left: -(BORDER_WIDTH + EDGE),
                right: -(BORDER_WIDTH + EDGE),
                top: layout.strip.top,
                height: layout.strip.height,
              }}
            >
              {children}
            </View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}
