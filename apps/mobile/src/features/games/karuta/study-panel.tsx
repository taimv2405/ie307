import type { ChatPartner, KarutaPair, KarutaState } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  Square,
  Volume2,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { sayJapanese } from "./call-voice";
import { CardFace } from "./card-face";
import { useKarutaColors } from "./karuta-colors";
import { Tatami } from "./tatami";
import { canRecordTakes, useTake } from "./use-take";

const SHARE = 1.42;
const deal = (turn: string) => ({
  from: { opacity: 0, transform: [{ translateY: -46 }, { rotate: turn }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { rotate: "0deg" }] },
});
const DEAL_LEFT = deal("-14deg");
const DEAL_RIGHT = deal("12deg");

type StudyPair = NonNullable<KarutaState["study"]>[number];

type StudyPanelProps = {
  roomId: string;
  study: StudyPair[];
  sides: KarutaState["sides"];
  myUserId: number;
  partner: ChatPartner;
  isMuted: boolean;
  isBusy: boolean;
  onReady: () => void;
};

export function StudyPanel({
  roomId,
  study,
  sides,
  myUserId,
  partner,
  isMuted,
  isBusy,
  onReady,
}: StudyPanelProps) {
  const { t } = useTranslation();
  const colors = useKarutaColors();
  const [index, setIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const { data: canRecord } = useQuery({
    queryKey: ["karutaCanRecord"],
    queryFn: canRecordTakes,
    networkMode: "always",
    staleTime: Infinity,
  });
  const { name, isAi } = partner;
  const pair = study[index];
  const mine = sides.find(({ playerId }) => playerId === myUserId);
  const theirs = sides.find(({ playerId }) => playerId !== myUserId);
  const isWaiting = mine?.isReady ?? false;
  const isSaved = ({ id, isRecorded }: StudyPair) =>
    isRecorded || savedIds.includes(id);
  const savedCount = study.filter(isSaved).length;
  const isLast = index === study.length - 1;

  const partnerNote = theirs?.isReady
    ? t("games.karuta.study.partnerReady", { name })
    : theirs && theirs.clips > 0
      ? t("games.karuta.study.partnerClips", { name, count: theirs.clips })
      : null;

  return (
    <View testID="karuta-study" className="flex-1">
      <Tatami />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow justify-center gap-4 px-8 py-4"
        showsVerticalScrollIndicator={false}
      >
        <PairOnMat key={pair.id} pair={pair} isMuted={isMuted} />
      </ScrollView>

      <View
        className="gap-3 border-t-[5px] px-4 pb-3 pt-3"
        style={{ backgroundColor: colors.strip, borderColor: colors.border }}
      >
        <View className="flex-row items-center justify-between">
          <Pressable
            role="button"
            testID="karuta-previous"
            aria-label={t("games.karuta.study.back")}
            disabled={index === 0}
            onPress={() => setIndex(index - 1)}
            className="h-11 w-11 items-center justify-center rounded-full active:opacity-60"
            style={{ opacity: index === 0 ? 0.25 : 1 }}
          >
            <Icon as={ChevronLeft} size={24} color={colors.panelInk} />
          </Pressable>
          <View className="flex-row items-center gap-1">
            {study.map((one, at) => (
              <Pressable
                key={one.id}
                role="button"
                testID={`karuta-dot-${at}`}
                aria-label={t(
                  isSaved(one)
                    ? "games.karuta.study.dotSaved"
                    : "games.karuta.study.dot",
                  { index: at + 1 },
                )}
                hitSlop={{ top: 14, bottom: 14 }}
                onPress={() => setIndex(at)}
                className="h-7 w-[22px] items-center justify-center"
              >
                <View
                  className="items-center justify-center rounded-[3px] border"
                  style={{
                    width: at === index ? 18 : 14,
                    height: at === index ? 25 : 20,
                    borderColor: isSaved(one)
                      ? colors.cardBack
                      : colors.panelSoft,
                    backgroundColor: isSaved(one)
                      ? colors.cardBack
                      : at === index
                        ? colors.quiet
                        : "transparent",
                  }}
                >
                  {isSaved(one) && (
                    <Icon
                      as={Check}
                      size={11}
                      strokeWidth={4}
                      color={colors.strip}
                    />
                  )}
                </View>
              </Pressable>
            ))}
          </View>
          <Pressable
            role="button"
            testID="karuta-next"
            aria-label={t("games.karuta.study.next")}
            disabled={isLast}
            onPress={() => setIndex(index + 1)}
            className="h-11 w-11 items-center justify-center rounded-full active:opacity-60"
            style={{ opacity: isLast ? 0.25 : 1 }}
          >
            <Icon as={ChevronRight} size={24} color={colors.panelInk} />
          </Pressable>
        </View>

        <TakeRow
          key={pair.id}
          roomId={roomId}
          pair={pair}
          canRecord={canRecord ?? true}
          isSaved={isSaved(pair)}
          isPractice={isAi}
          idleHint={t(
            isAi ? "games.karuta.study.alone" : "games.karuta.study.body",
            { name },
          )}
          onSaved={(id) => setSavedIds((ids) => [...ids, id])}
        />

        <View className="gap-1.5">
          <Button
            testID="karuta-ready"
            variant={
              isLast || savedCount === study.length ? "default" : "outline"
            }
            className="h-13 sm:h-13"
            disabled={isWaiting || isBusy}
            onPress={onReady}
          >
            <Text>
              {isWaiting
                ? t("games.karuta.study.waiting", { name })
                : savedCount > 0 || isAi || canRecord === false
                  ? t("games.karuta.study.ready")
                  : t("games.karuta.study.skip")}
            </Text>
          </Button>
          <Text
            testID="karuta-partner-note"
            accessibilityLiveRegion="polite"
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
            className="min-h-5 text-center text-[13px] font-bold"
            style={{ color: colors.panelSoft }}
          >
            {partnerNote ?? ""}
          </Text>
        </View>
      </View>
    </View>
  );
}

function PairOnMat({ pair, isMuted }: { pair: KarutaPair; isMuted: boolean }) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const colors = useKarutaColors();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { noun, nounReading, particle, verb, verbReading } = pair;
  const width = Math.min(138, (screenWidth - 90) / 2, screenHeight * 0.16);
  const height = width * SHARE;
  const spoken = noun + particle + verbReading;

  useEffect(() => {
    if (isMuted) return;
    const timer = setTimeout(() => sayJapanese(spoken), 250);
    return () => clearTimeout(timer);
  }, [spoken, isMuted]);

  const halves = [
    {
      text: noun + particle,
      reading: nounReading + particle,
      back: colors.crimson,
      accent: { length: particle.length, color: colors.crimson },
      motion: DEAL_LEFT,
    },
    {
      text: verb,
      reading: verbReading,
      back: colors.cardBack,
      accent: undefined,
      motion: DEAL_RIGHT,
    },
  ];

  return (
    <>
      <View
        role="img"
        aria-label={`${noun}${particle}${verb}`}
        className="flex-row justify-center gap-4"
      >
        {halves.map(({ text, reading, back, accent, motion }, index) => (
          <Animated.View
            key={index}
            style={{
              width,
              height,
              animationName: ms(1) > 0 ? motion : undefined,
              animationDuration: ms(420),
              animationDelay: ms(index * 90),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "both",
            }}
          >
            <CardFace
              verb={text}
              verbReading={reading}
              width={width}
              height={height}
              back={back}
              accent={accent}
            />
          </Animated.View>
        ))}
      </View>
      <View
        className="items-center gap-0.5 self-center rounded-2xl px-5 py-2.5"
        style={{ backgroundColor: colors.strip }}
      >
        <Text
          testID="karuta-meaning"
          className="text-center text-[19px] font-extrabold leading-7"
          style={{ color: colors.panelInk }}
        >
          {pair[language]}
        </Text>
        <Pressable
          role="button"
          testID="karuta-listen"
          onPress={() => sayJapanese(spoken)}
          className="min-h-11 flex-row items-center gap-2 px-3 active:opacity-60"
        >
          <Icon as={Volume2} size={20} color={colors.crimson} />
          <Text
            className="text-[15px] font-extrabold"
            style={{ color: colors.crimson }}
          >
            {t("games.karuta.study.listen")}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

type TakeRowProps = {
  roomId: string;
  pair: StudyPair;
  canRecord: boolean;
  isSaved: boolean;
  isPractice: boolean;
  idleHint: string;
  onSaved: (pairId: string) => void;
};

function TakeRow({
  roomId,
  pair,
  canRecord,
  isSaved,
  isPractice,
  idleHint,
  onSaved,
}: TakeRowProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useKarutaColors();
  const { state, start, stop } = useTake(roomId, pair, onSaved);
  const text = pair.noun + pair.particle;
  const isListening = state.phase === "listening";
  const isBusy = state.phase === "starting" || state.phase === "checking";
  const problem = state.phase === "idle" ? state.problem : null;

  const hint = isListening
    ? state.heard || t("games.karuta.study.say", { text })
    : state.phase === "checking"
      ? t("games.karuta.study.checking")
      : problem
        ? t(`games.karuta.problems.${problem}`, { text })
        : isSaved
          ? t("games.karuta.study.saved")
          : canRecord
            ? idleHint
            : t("games.karuta.problems.unavailable");

  return (
    <View className="flex-row items-center gap-3.5">
      {canRecord && (
        <Pressable
          role="button"
          testID="karuta-record"
          aria-label={t(
            isListening
              ? "games.karuta.study.stop"
              : isSaved
                ? "games.karuta.study.again"
                : isPractice
                  ? "games.karuta.study.practise"
                  : "games.karuta.study.record",
          )}
          disabled={isBusy}
          onPress={isListening ? stop : start}
          className="h-[68px] w-[68px] items-center justify-center rounded-full border-b-4 active:opacity-80"
          style={{
            backgroundColor:
              isSaved && !isListening ? colors.good : colors.crimson,
            borderBottomColor: colors.crimsonEdge,
          }}
        >
          {isListening && (
            <Animated.View
              aria-hidden
              style={{
                position: "absolute",
                width: 68,
                height: 68,
                borderRadius: 34,
                borderWidth: 3,
                borderColor: colors.crimson,
                opacity: 0.5,
                transform: [{ scale: 1.05 + state.volume * 0.35 }],
                transitionProperty: "transform",
                transitionDuration: ms(100),
              }}
            />
          )}
          {isBusy ? (
            <ActivityIndicator color={colors.onCrimson} />
          ) : (
            <Icon
              as={isListening ? Square : isSaved ? Check : Mic}
              size={28}
              color={colors.onCrimson}
            />
          )}
        </Pressable>
      )}
      <Text
        testID="karuta-take-hint"
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.5}
        className="min-h-[60px] flex-1 text-[15px] font-bold leading-[21px]"
        style={{
          color: problem ? colors.crimson : colors.panelInk,
          textAlignVertical: "center",
        }}
      >
        {hint}
      </Text>
    </View>
  );
}
