// Lucian UX/UI Prompt #026 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#026

import { addKanaMark, type StonesPuzzle } from "@ie307/contracts";
import { Mic, RotateCcw, Send, Square } from "lucide-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { readHeard } from "@/lib/games/stones-api";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { stopVoice } from "@/lib/voice/voice-player";

import { PadButton } from "./pad-button";
import { useStonesColors } from "./stones-colors";
import { useJapaneseSpeech } from "../shiritori/use-japanese-speech";

const dropIn = {
  from: { opacity: 0, transform: [{ translateY: -18 }, { scale: 0.8 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const breathe = {
  "0%": { transform: [{ scale: 1 }], opacity: 0.45 },
  "100%": { transform: [{ scale: 1.7 }], opacity: 0 },
};

type AnswerPadProps = {
  roomId: string;
  puzzle: StonesPuzzle;
  isBusy: boolean;
  onAnswer: (answers: string[]) => void;
};

export function AnswerPad({
  roomId,
  puzzle: { slots, syllables, tiles },
  isBusy,
  onAnswer,
}: AnswerPadProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const reducedMotion = useReducedMotion();
  const colors = useStonesColors();
  const marks = slots.flat();
  const [placed, setPlaced] = useState<(number | null)[]>(() =>
    marks.map(() => null),
  );
  const [voice, setVoice] = useState<
    { step: "reading" } | { step: "heard"; readings: string[] } | null
  >(null);

  const [problem, setProblem] = useState<string | null>(null);

  const speech = useJapaneseSpeech(
    (candidates) => {
      setVoice({ step: "reading" });
      readHeard(roomId, candidates.slice(0, 8)).then(
        ({ readings }) => {
          if (readings.length > 0) {
            setVoice({ step: "heard", readings });
          } else {
            setVoice(null);
            setProblem(t("games.stones.speech.notHeard"));
          }
        },
        () => {
          setVoice(null);
          setProblem(t("games.errors.action"));
        },
      );
    },
    (reason) => setProblem(t(`games.stones.speech.${reason}`)),
  );

  const cancelSpeech = useEffectEvent(speech.cancel);
  useEffect(() => () => cancelSpeech(), []);

  const kana = placed.map((tile, index) =>
    tile === null ? null : addKanaMark(tiles[tile], marks[index]),
  );
  const isFull = kana.every((char) => char !== null);

  function put(slot: number, tile: number | null) {
    setProblem(null);
    setPlaced(placed.map((other, index) => (index === slot ? tile : other)));
  }

  function listen() {
    stopVoice();
    setProblem(null);
    setVoice(null);
    speech.start();
  }

  if (speech.isListening || voice) {
    return (
      <View testID="stones-voice" className="gap-3">
        <View
          accessibilityLiveRegion="polite"
          className="min-h-[132px] items-center justify-center gap-1.5 rounded-3xl px-4 py-3"
          style={{ backgroundColor: colors.slot }}
        >
          {speech.isListening && (
            <>
              <View className="h-14 w-14">
                {!reducedMotion && (
                  <Animated.View
                    style={{
                      position: "absolute",
                      inset: 0,
                      animationName: breathe,
                      animationDuration: 1100,
                      animationIterationCount: "infinite",
                      animationTimingFunction: "ease-out",
                    }}
                  >
                    <View
                      className="flex-1 rounded-full"
                      style={{ backgroundColor: colors.action }}
                    />
                  </Animated.View>
                )}
                <View
                  className="h-14 w-14 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.action }}
                >
                  <Icon as={Mic} size={26} color={colors.onAction} />
                </View>
              </View>
              <Text
                className="mt-1 text-center font-bold"
                style={{ color: colors.ink }}
              >
                {t("games.stones.answer.listening")}
              </Text>
            </>
          )}
          {!speech.isListening && voice?.step === "reading" && (
            <ActivityIndicator color={colors.action} />
          )}
          {!speech.isListening && voice?.step === "heard" && (
            <>
              <Text
                className="text-[13px] font-bold"
                style={{ color: colors.inkSoft }}
              >
                {t("games.stones.answer.heard")}
              </Text>
              <Text
                testID="stones-heard"
                numberOfLines={1}
                adjustsFontSizeToFit
                className="text-[32px] font-black leading-[44px]"
                style={{ color: colors.reading }}
              >
                {voice.readings[0]}
              </Text>
              {voice.readings.length > 1 && (
                <Text
                  className="text-center text-[13px] font-bold"
                  style={{ color: colors.inkSoft }}
                >
                  {t("games.stones.answer.alsoHeard", {
                    readings: voice.readings.slice(1).join("、"),
                  })}
                </Text>
              )}
            </>
          )}
        </View>
        <View className="flex-row gap-2.5">
          {speech.isListening ? (
            <PadButton
              testID="stones-stop"
              className="flex-1"
              variant="quiet"
              icon={Square}
              label={t("games.stones.answer.stop")}
              onPress={speech.finish}
            />
          ) : (
            <>
              <PadButton
                testID="stones-again"
                className="flex-1"
                variant="quiet"
                icon={RotateCcw}
                label={t("games.stones.answer.again")}
                disabled={voice?.step !== "heard" || isBusy}
                onPress={listen}
              />
              <PadButton
                testID="stones-send-heard"
                className="flex-1"
                icon={Send}
                label={t("games.stones.answer.send")}
                isBusy={isBusy}
                disabled={voice?.step !== "heard"}
                onPress={() => {
                  if (voice?.step === "heard") onAnswer(voice.readings);
                }}
              />
            </>
          )}
        </View>
        {voice?.step === "heard" && !speech.isListening && (
          <Pressable
            role="button"
            testID="stones-use-tiles"
            onPress={() => setVoice(null)}
            className="h-9 items-center justify-center active:opacity-70"
          >
            <Text
              className="text-[13px] font-extrabold underline"
              style={{ color: colors.inkSoft }}
            >
              {t("games.stones.answer.title")}
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View className="gap-2.5">
      {problem && (
        <Text
          testID="stones-speech-problem"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={1.4}
          className="rounded-xl px-3 py-1.5 text-center text-[13px] font-bold leading-[18px]"
          style={{ color: colors.bad, backgroundColor: colors.badSoft }}
        >
          {problem}
        </Text>
      )}
      <View className="flex-row justify-center gap-4">
        {slots.map((group, side) => {
          const start = side === 0 ? 0 : slots[0].length;
          return (
            <View key={side} className="items-center gap-1">
              <View className="flex-row gap-1.5">
                {group.map((mark, at) => {
                  const index = start + at;
                  const char = kana[index];
                  return (
                    <Pressable
                      key={index}
                      role="button"
                      testID={`stones-slot-${index}`}
                      aria-label={
                        char
                          ? t("games.stones.answer.slot", {
                              index: index + 1,
                              kana: char,
                            })
                          : t("games.stones.answer.emptySlot", {
                              index: index + 1,
                            })
                      }
                      disabled={char === null || isBusy}
                      onPress={() => put(index, null)}
                      className="h-[50px] w-[50px] items-center justify-center rounded-[14px] border-2"
                      style={{
                        backgroundColor: char ? colors.glowSoft : colors.slot,
                        borderColor: char ? colors.glow : colors.panelEdge,
                        borderStyle: char ? "solid" : "dashed",
                      }}
                    >
                      {char ? (
                        <Animated.View
                          style={{
                            animationName: dropIn,
                            animationDuration: ms(400),
                            animationTimingFunction: LUCIAN_SPRING,
                            animationFillMode: "both",
                          }}
                        >
                          <Text
                            allowFontScaling={false}
                            numberOfLines={1}
                            className={cn(
                              "font-black leading-[36px]",
                              char.length > 1 ? "text-[22px]" : "text-[25px]",
                            )}
                            style={{ color: colors.ink }}
                          >
                            {char}
                          </Text>
                        </Animated.View>
                      ) : (
                        mark !== "" && (
                          <Text
                            allowFontScaling={false}
                            className="absolute -right-3.5 -top-0.5 text-[38px] font-black leading-[48px]"
                            style={{ color: colors.reading }}
                          >
                            {mark}
                          </Text>
                        )
                      )}
                    </Pressable>
                  );
                })}
              </View>
              <Text
                maxFontSizeMultiplier={1.2}
                className="text-[12px] font-extrabold uppercase leading-[16px]"
                style={{ color: colors.inkSoft }}
              >
                {syllables[side]}
              </Text>
            </View>
          );
        })}
      </View>

      {[0, 5].map((from) => (
        <View key={from} className="flex-row gap-1.5">
          {tiles.slice(from, from + 5).map((tile, at) => {
            const index = from + at;
            const isUsed = placed.includes(index);
            return (
              <Pressable
                key={index}
                role="button"
                testID={`stones-tile-${index}`}
                aria-label={t("games.stones.answer.tile", { kana: tile })}
                disabled={isUsed || isFull || isBusy}
                onPress={() => put(placed.indexOf(null), index)}
                className={cn(
                  "h-[46px] flex-1 items-center justify-center rounded-xl border border-b-4 active:opacity-70",
                  isUsed && "opacity-25",
                )}
                style={{
                  backgroundColor: colors.tile,
                  borderColor: colors.tileEdge,
                }}
              >
                <Text
                  allowFontScaling={false}
                  className="text-[21px] font-black leading-[30px]"
                  style={{ color: colors.ink }}
                >
                  {tile}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View className="flex-row gap-2.5">
        <PadButton
          testID="stones-speak"
          className="flex-1"
          variant="quiet"
          icon={Mic}
          label={t("games.stones.answer.speak")}
          disabled={isBusy}
          onPress={listen}
        />
        <PadButton
          testID="stones-send"
          className="flex-1"
          icon={Send}
          label={t("games.stones.answer.send")}
          isBusy={isBusy}
          disabled={!isFull}
          onPress={() => onAnswer([kana.join("")])}
        />
      </View>
    </View>
  );
}
