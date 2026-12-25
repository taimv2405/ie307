import type { StonesFinalWord, StonesState } from "@ie307/contracts";
import { Check, Volume2, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

import { AnswerPad } from "./answer-pad";
import { PadButton } from "./pad-button";
import { useStonesColors } from "./stones-colors";

type FinalPanelProps = {
  roomId: string;
  state: StonesState;
  partnerName: string;
  isBusy: boolean;
  onAnswer: (index: number, answers: string[]) => void;
};

export function FinalPanel({
  roomId,
  state: { finalWords, partnerAnswered, phase },
  partnerName,
  isBusy,
  onAnswer,
}: FinalPanelProps) {
  const { t } = useTranslation();
  const colors = useStonesColors();
  const [picked, setPicked] = useState(0);
  const word = finalWords[picked];
  const nextOpen = finalWords.findIndex(({ result }) => result === null);
  const isClosing = phase === "closing";
  if (!word) return null;

  return (
    <View testID="stones-final" className="gap-2.5">
      <View className="flex-row items-center justify-between gap-3">
        <Text
          maxFontSizeMultiplier={1.3}
          className="shrink text-[14px] font-black"
          style={{ color: colors.ink }}
        >
          {t("games.stones.final.title")}
        </Text>
        <Text
          testID="stones-partner-progress"
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          className="shrink-0 text-[12px] font-extrabold"
          style={{ color: colors.inkSoft }}
        >
          {t("games.stones.final.partner", {
            name: partnerName,
            count: partnerAnswered,
            total: finalWords.length,
          })}
        </Text>
      </View>

      <View role="tablist" className="flex-row gap-2">
        {finalWords.map(({ word: text, syllables, result }, index) => {
          const isPicked = index === picked;
          return (
            <Pressable
              key={text}
              role="tab"
              testID={`stones-final-${index}`}
              aria-selected={isPicked}
              aria-label={t("games.stones.final.word", {
                index: index + 1,
                word: text,
              })}
              disabled={isBusy}
              onPress={() => setPicked(index)}
              className="min-h-[54px] flex-1 items-center justify-center rounded-2xl border-2 px-1 active:opacity-80"
              style={{
                backgroundColor: isPicked ? colors.glow : colors.slot,
                borderColor: isPicked ? colors.glow : colors.panelEdge,
              }}
            >
              <View className="flex-row items-center gap-1">
                <Text
                  allowFontScaling={false}
                  className="text-[21px] font-black leading-[29px]"
                  style={{ color: isPicked ? colors.onGlow : colors.ink }}
                >
                  {text}
                </Text>
                {result && (
                  <View
                    className="h-[18px] w-[18px] items-center justify-center rounded-full"
                    style={{
                      backgroundColor: result.isRight
                        ? colors.goodSoft
                        : colors.badSoft,
                    }}
                  >
                    <Icon
                      as={result.isRight ? Check : X}
                      size={12}
                      strokeWidth={4}
                      color={result.isRight ? colors.good : colors.bad}
                    />
                  </View>
                )}
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
                className="text-[10.5px] font-extrabold uppercase leading-[14px]"
                style={{ color: isPicked ? colors.onGlow : colors.inkSoft }}
              >
                {syllables.join(" ")}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {word.result ? (
        <>
          <FinalResult word={word.word} result={word.result} />
          {isClosing || nextOpen < 0 ? (
            <View className="min-h-13 flex-row items-center justify-center gap-2.5">
              <Illustration name="amphora" size={30} />
              <Text
                testID="stones-final-wait"
                className="shrink text-center text-[14px] font-extrabold"
                style={{ color: colors.ink }}
              >
                {isClosing
                  ? t("games.stones.final.closing")
                  : t("games.stones.final.done", { name: partnerName })}
              </Text>
            </View>
          ) : (
            <PadButton
              testID="stones-next-word"
              label={t("games.stones.final.next")}
              onPress={() => setPicked(nextOpen)}
            />
          )}
        </>
      ) : (
        <AnswerPad
          key={word.word}
          roomId={roomId}
          puzzle={word}
          isBusy={isBusy}
          onAnswer={(answers) => onAnswer(picked, answers)}
        />
      )}
    </View>
  );
}

type FinalResultProps = {
  word: string;
  result: NonNullable<StonesFinalWord["result"]>;
};

function FinalResult({ word, result }: FinalResultProps) {
  const { t, i18n } = useTranslation();
  const colors = useStonesColors();
  const pronounce = usePronunciation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { isRight, given, readings, falseFriend } = result;
  const color = isRight ? colors.good : colors.bad;

  return (
    <Pressable
      role="button"
      testID="stones-final-result"
      accessibilityLiveRegion="polite"
      aria-label={t("games.listen", { word })}
      onPress={() => void pronounce(word)}
      className="gap-0.5 rounded-3xl px-4 py-3 active:opacity-80"
      style={{ backgroundColor: isRight ? colors.goodSoft : colors.badSoft }}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-[14px] font-black" style={{ color }}>
          {t(
            isRight
              ? "games.stones.final.right"
              : given === null
                ? "games.stones.final.late"
                : "games.stones.final.wrong",
          )}
        </Text>
        <Icon as={Volume2} size={18} color={color} />
      </View>
      <Text
        className="text-[24px] font-black leading-[34px]"
        style={{ color: colors.ink }}
      >
        {readings.join("")}
      </Text>
      <Text
        className="text-[14px] font-bold leading-[20px]"
        style={{ color: colors.ink }}
      >
        {result[language]}
      </Text>
      {!isRight && given !== null && (
        <Text
          className="text-[13px] font-semibold"
          style={{ color: colors.inkSoft }}
        >
          {t("games.stones.final.given", { given })}
        </Text>
      )}
      {falseFriend && (
        <Text
          className="text-[13px] font-semibold leading-[18px]"
          style={{ color: colors.inkSoft }}
        >
          {falseFriend}
        </Text>
      )}
    </Pressable>
  );
}
