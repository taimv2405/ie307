// Lucian UX/UI Prompt #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#333

import { Trash2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, { steps, useReducedMotion } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { formatDuration } from "@/lib/voice/levels";

import { VoiceBars } from "./voice-bars";

const blink = { "0%": { opacity: 1 }, "50%": { opacity: 0.25 } };

type RecordingBarProps = {
  durationMs: number;
  levels: number[];
  /** Held down, so letting go sends it and sliding left throws it away. */
  isHeld: boolean;
  isFull: boolean;
  onDiscard: () => void;
};

/** Takes the place of the text field while a voice message is recorded. */
export function RecordingBar({
  durationMs,
  levels,
  isHeld,
  isFull,
  onDiscard,
}: RecordingBarProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();

  return (
    <View
      testID="voice-recording"
      className="h-12 flex-1 flex-row items-center gap-2 overflow-hidden rounded-3xl bg-muted pl-1.5 pr-3"
    >
      {!isHeld && (
        <Pressable
          role="button"
          testID="voice-discard"
          aria-label={t("social.chat.voice.discard")}
          onPress={onDiscard}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-destructive-container"
        >
          <Icon as={Trash2} size={20} className="text-destructive" />
        </Pressable>
      )}
      <Animated.View
        style={{
          marginLeft: isHeld ? 10 : 0,
          animationName: isFull || reducedMotion ? undefined : blink,
          animationDuration: 1000,
          animationIterationCount: "infinite",
          animationTimingFunction: steps(2),
        }}
      >
        <View className="h-2.5 w-2.5 rounded-full bg-destructive" />
      </Animated.View>
      <Text
        testID="voice-duration"
        style={{ fontVariant: ["tabular-nums"] }}
        className="text-[13px] font-extrabold"
      >
        {formatDuration(durationMs)}
      </Text>
      <View className="h-7 min-w-0 flex-1 flex-row items-center justify-end overflow-hidden">
        <VoiceBars levels={levels} height={28} />
      </View>
      {(isHeld || isFull) && (
        <Text className="text-xs font-bold text-muted-foreground">
          {t(isFull ? "social.chat.voice.full" : "social.chat.voice.slide")}
        </Text>
      )}
    </View>
  );
}
