// Lucian UX/UI Prompt #007 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#007

import type { VoiceClip } from "@ie307/contracts";
import { Pause, Play, RotateCcw } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAppColors } from "@/lib/theme/app-theme";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/lib/voice/levels";
import { useVoicePlayback } from "@/lib/voice/voice-player";

import { VoiceBars } from "./voice-bars";

type VoiceBubbleProps = { playKey: string; voice: VoiceClip; isMine: boolean };

/** Shows a recording. The message around it is what plays when pressed. */
export function VoiceBubble({ playKey, voice, isMine }: VoiceBubbleProps) {
  const { t } = useTranslation();
  const colors = useAppColors();
  const playback = useVoicePlayback();
  const isLoaded = playback.key === playKey;
  const phase = isLoaded ? playback.phase : "paused";
  const positionMs = isLoaded ? playback.positionMs : 0;
  const isUntouched = positionMs === 0 && phase !== "playing";
  const tone = isMine ? "text-primary-foreground" : "text-card-foreground";

  return (
    <View className="gap-1">
      <View className="flex-row items-center gap-2.5">
        <View
          className={cn(
            "h-10 w-10 items-center justify-center rounded-full",
            isMine ? "bg-primary-foreground" : "bg-primary",
          )}
        >
          {phase === "loading" ? (
            <ActivityIndicator
              size="small"
              color={isMine ? colors.primary : colors.primaryForeground}
            />
          ) : (
            <Icon
              as={
                phase === "playing"
                  ? Pause
                  : phase === "failed"
                    ? RotateCcw
                    : Play
              }
              size={18}
              strokeWidth={2.75}
              className={isMine ? "text-primary" : "text-primary-foreground"}
            />
          )}
        </View>
        <VoiceBars
          levels={voice.levels}
          height={30}
          progress={isUntouched ? 1 : positionMs / voice.durationMs}
          onPrimary={isMine}
        />
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className={cn("text-xs font-extrabold", tone)}
        >
          {formatDuration(
            isUntouched ? Math.max(1000, voice.durationMs) : positionMs,
          )}
        </Text>
      </View>
      {phase === "failed" && (
        <Text className={cn("text-xs font-bold", tone)}>
          {t("social.chat.voice.playFailed")}
        </Text>
      )}
    </View>
  );
}
