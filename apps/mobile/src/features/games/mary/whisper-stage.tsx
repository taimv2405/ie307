// Lucian UX/UI Prompt #457 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#457

import {
  getMaryLine,
  MARY_PLACES,
  type MaryPlaceId,
  type MaryState,
} from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import {
  ArrowLeft,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type GestureResponderEvent,
  Linking,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { NIGHT_COLORS } from "@/components/mary/night-theme";
import { TimeLeft } from "@/components/mary/time-left";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { placeMary, sendWhisper } from "@/lib/mary/mary-api";
import { putMary } from "@/lib/mary/mary-games";
import { playCall, sayLine } from "@/lib/mary/mary-sounds";
import { canWhisper, useWhisper } from "@/lib/mary/use-whisper";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { NightButton } from "./night-button";
import { LineText, NightText } from "./night-text";
import { PLACE_PICTURES } from "./place-pictures";

const MORPH = cubicBezier(0.3, 1.25, 0.5, 1);
const BARS = 15;
const FAILURES_BEFORE_HELP = 2;
const HOLD_MS = 350;
const MOON_SIZE = 156;

type WhisperStageProps = {
  game: MaryState;
  placeId: MaryPlaceId;
  partnerName: string;
  endsAt: number | null;
  onBack: () => void;
};

export function WhisperStage({
  game,
  placeId,
  partnerName,
  endsAt,
  onBack,
}: WhisperStageProps) {
  const { t } = useTranslation();
  const { haunting, level } = game.partner;
  const line = getMaryLine(haunting, placeId);
  const whisper = useWhisper(placeId, haunting);
  const { state } = whisper;
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const stopSoundRef = useRef<(() => void) | null>(null);
  const pressedAtRef = useRef(0);
  const releasedAtRef = useRef(0);
  const wasIdleRef = useRef(false);

  useEffect(() => {
    let isActive = true;
    void canWhisper().then((can) => {
      if (isActive) setIsSupported(can);
    });
    return () => {
      isActive = false;
      stopSoundRef.current?.();
    };
  }, []);

  const place = useMutation({
    mutationFn: (isWhispered: boolean) =>
      isWhispered && state.phase === "ready"
        ? sendWhisper(game, placeId, state.take)
        : placeMary(game, placeId),
    onSuccess: putMary,
    onError: () => showErrorToast(t("games.errors.action")),
  });

  function stopSound() {
    stopSoundRef.current?.();
    stopSoundRef.current = null;
  }
  function listenToLine() {
    stopSound();
    stopSoundRef.current = sayLine(line.text, haunting);
  }
  function listenToTake() {
    if (state.phase !== "ready") return;
    stopSound();
    stopSoundRef.current = playCall({
      voice: { kind: "recording", uri: state.take.uri },
      backgroundUri: null,
      haunting,
      level,
      isEarpiece: false,
      onEnd: () => undefined,
      onFail: () => showErrorToast(t("mary.listening.failed")),
    });
  }

  const isListening = state.phase === "listening";
  const isActive = isListening || state.phase === "starting";
  const problem = state.phase === "idle" ? state.problem : null;
  const isRefused =
    problem === "denied" || problem === "blocked" || problem === "unavailable";
  const needsHelp =
    isSupported === false ||
    isRefused ||
    whisper.failures >= FAILURES_BEFORE_HELP;

  return (
    <View testID="mary-whisper" className="flex-1">
      <View className="flex-row items-center gap-2 px-3 pt-1">
        <Pressable
          role="button"
          testID="mary-whisper-back"
          aria-label={t("mary.whisper.back")}
          disabled={isActive || place.isPending}
          onPress={onBack}
          className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-70"
        >
          <Icon as={ArrowLeft} size={20} />
        </Pressable>
        <Text className="min-w-0 flex-1 text-[13px] font-bold leading-[18px] text-muted-foreground">
          {t(`mary.whisper.title.${haunting}`, { name: partnerName })}
        </Text>
        <TimeLeft endsAt={endsAt} className="pr-2 text-warm" />
      </View>

      <ScrollView contentContainerClassName="grow items-center justify-center gap-5 px-5 py-4">
        <View
          className="items-center justify-center"
          style={{
            width: MOON_SIZE,
            height: MOON_SIZE,
            borderRadius: MOON_SIZE / 2,
            backgroundColor: NIGHT_COLORS[haunting].moon,
          }}
        >
          <Image
            source={PLACE_PICTURES[placeId]}
            style={{ width: 96, height: 96 }}
            contentFit="contain"
            accessible={false}
          />
        </View>
        <View className="items-center gap-3">
          <LineText
            line={line}
            size={27}
            highlighted={MARY_PLACES[placeId].parts}
          />
          <Text className="text-center text-sm leading-5 text-muted-foreground">
            {line.romaji}
          </Text>
          <Pressable
            role="button"
            testID="mary-hear-line"
            disabled={isActive}
            onPress={listenToLine}
            className={cn(
              "min-h-11 flex-row items-center gap-2 rounded-full bg-white/10 px-4 py-2 active:opacity-70",
              isActive && "opacity-40",
            )}
          >
            <Icon as={Volume2} size={16} />
            <Text className="text-[13px] font-extrabold">
              {t("mary.whisper.hearLine")}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <View className="gap-3 px-5 pb-4">
        <View
          accessibilityLiveRegion="polite"
          className="min-h-12 items-center justify-center"
        >
          {isListening ? (
            <NightText
              testID="mary-heard"
              numberOfLines={2}
              className="text-center text-base text-warm"
            >
              {state.heard || "…"}
            </NightText>
          ) : state.phase === "ready" ? (
            <Text className="text-center font-extrabold text-success">
              {t("mary.whisper.ready")}
            </Text>
          ) : problem ? (
            <>
              <Text
                testID={`mary-problem-${problem}`}
                className="text-center text-sm font-bold leading-5 text-destructive"
              >
                {t(`mary.whisper.problems.${problem}`)}
              </Text>
              {state.phase === "idle" && state.heard !== "" && (
                <Text
                  numberOfLines={2}
                  className="text-center text-[13px] text-muted-foreground"
                >
                  {t("mary.whisper.heard", { text: state.heard })}
                </Text>
              )}
            </>
          ) : (
            <Text className="text-center text-sm leading-5 text-muted-foreground">
              {t(
                isSupported === false
                  ? "mary.whisper.unsupported"
                  : "mary.whisper.hint",
              )}
            </Text>
          )}
        </View>

        {state.phase === "ready" ? (
          <View className="flex-row gap-2.5">
            <Pressable
              role="button"
              testID="mary-retake"
              aria-label={t("mary.whisper.again")}
              disabled={place.isPending}
              onPress={() => {
                stopSound();
                whisper.reset();
              }}
              className="h-14 w-14 items-center justify-center rounded-2xl bg-white/10 active:opacity-70"
            >
              <Icon as={RotateCcw} size={20} />
            </Pressable>
            <Pressable
              role="button"
              testID="mary-hear-take"
              aria-label={t("mary.whisper.hearTake")}
              onPress={listenToTake}
              className="h-14 w-14 items-center justify-center rounded-2xl bg-white/10 active:opacity-70"
            >
              <Icon as={Play} size={20} />
            </Pressable>
            <NightButton
              testID="mary-send-whisper"
              className="flex-1"
              label={t("mary.whisper.send")}
              isBusy={place.isPending}
              icon={
                <Icon as={Send} size={18} className="text-primary-foreground" />
              }
              onPress={() => {
                stopSound();
                place.mutate(true);
              }}
            />
          </View>
        ) : (
          isSupported !== false && (
            <RecordButton
              phase={isListening ? "listening" : isActive ? "starting" : "idle"}
              volume={isListening ? state.volume : 0}
              isDisabled={isSupported === null || place.isPending}
              label={t(isActive ? "mary.whisper.stop" : "mary.whisper.record")}
              onPress={() => {
                if (Date.now() - releasedAtRef.current < HOLD_MS) return;
                if (isActive) whisper.stop();
                else whisper.start();
              }}
              onPressIn={(event) => {
                pressedAtRef.current = event.nativeEvent.timestamp;
                wasIdleRef.current = !isActive;
                if (isActive) return;
                stopSound();
                whisper.start();
              }}
              onPressOut={(event) => {
                releasedAtRef.current = Date.now();
                const wasHeld =
                  event.nativeEvent.timestamp - pressedAtRef.current > HOLD_MS;
                if (!wasIdleRef.current || wasHeld) whisper.stop();
              }}
            />
          )
        )}

        {problem === "blocked" && (
          <NightButton
            variant="outline"
            testID="mary-open-settings"
            label={t("games.hunt.openSettings")}
            onPress={() => void Linking.openSettings()}
          />
        )}
        <NightButton
          testID="mary-machine"
          variant={needsHelp ? "default" : "ghost"}
          label={t("mary.whisper.machine")}
          disabled={isActive || state.phase === "ready"}
          isBusy={place.isPending && state.phase !== "ready"}
          onPress={() => {
            stopSound();
            place.mutate(false);
          }}
        />
      </View>
    </View>
  );
}

type RecordButtonProps = {
  phase: "idle" | "starting" | "listening";
  volume: number;
  isDisabled: boolean;
  label: string;
  onPress: () => void;
  onPressIn: (event: GestureResponderEvent) => void;
  onPressOut: (event: GestureResponderEvent) => void;
};

function RecordButton({
  phase,
  volume,
  isDisabled,
  label,
  onPress,
  onPressIn,
  onPressOut,
}: RecordButtonProps) {
  const ms = useMotionMs();
  const isOpen = phase !== "idle";

  return (
    <View className="h-[72px] items-center justify-center">
      <Pressable
        role="button"
        testID="mary-record"
        aria-label={label}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        className={cn(isDisabled && "opacity-50")}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            width: isOpen ? 268 : 72,
            height: 72,
            borderRadius: 36,
            overflow: "hidden",
            transitionProperty: "width",
            transitionDuration: ms(520),
            transitionTimingFunction: MORPH,
          }}
        >
          <View className="flex-1 flex-row items-center justify-end bg-primary">
            {isOpen && (
              <View className="h-full flex-1 flex-row items-center justify-center gap-1.5 pl-6">
                {Array.from({ length: BARS }, (_, bar) => {
                  const middle = 1 - Math.abs(bar - (BARS - 1) / 2) / BARS;
                  const sway = 0.55 + 0.45 * Math.abs(Math.sin(bar * 2.3));
                  return (
                    <Animated.View
                      key={bar}
                      style={{
                        width: 4,
                        borderRadius: 2,
                        backgroundColor: "#fff",
                        height: 5 + 38 * volume * middle * sway,
                        transitionProperty: "height",
                        transitionDuration: ms(110),
                      }}
                    />
                  );
                })}
              </View>
            )}
            <View className="h-[72px] w-[72px] items-center justify-center">
              <Icon
                as={isOpen ? Square : Mic}
                size={isOpen ? 22 : 30}
                className="text-primary-foreground"
              />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
}
