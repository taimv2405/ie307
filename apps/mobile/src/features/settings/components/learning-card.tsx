import { GraduationCap, Target, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  DAILY_GOALS,
  LEARNING_LEVELS,
  TTS_SPEEDS,
  type TtsSpeed,
  useLearningPreferences,
  useLearningPreferencesActions,
} from "@/lib/learning/preferences";
import { cn } from "@/lib/utils";

const TTS_SPEED_ROWS = [
  TTS_SPEEDS.slice(0, 4),
  TTS_SPEEDS.slice(4, 8),
] as const;

function getSpeedLabelKey(speed: TtsSpeed) {
  if (speed <= 0.5) return "settings.learning.speeds.verySlow" as const;
  if (speed < 1) return "settings.learning.speeds.slow" as const;
  if (speed === 1) return "settings.learning.speeds.normal" as const;
  if (speed <= 1.5) return "settings.learning.speeds.fast" as const;
  return "settings.learning.speeds.veryFast" as const;
}

type ChoicePillsProps<T extends string | number> = {
  options: readonly { value: T; label: string }[];
  value: T;
  compact?: boolean;
  onSelect: (value: T) => void;
};

function ChoicePills<T extends string | number>({
  options,
  value,
  compact = false,
  onSelect,
}: ChoicePillsProps<T>) {
  return (
    <View className={cn("mt-2.5 flex-row", compact ? "gap-1.5" : "gap-2")}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            role="radio"
            aria-checked={active}
            onPress={() => onSelect(option.value)}
            className={cn(
              "min-h-9 min-w-0 flex-1 items-center justify-center rounded-2xl border-2 py-1.5 active:opacity-80",
              compact ? "px-1" : "px-3",
              active
                ? "border-primary bg-primary-container"
                : "border-transparent bg-muted",
            )}
          >
            <Text
              className={cn(
                "font-extrabold",
                compact ? "text-xs" : "text-sm",
                active
                  ? "text-primary-container-foreground"
                  : "text-muted-foreground",
              )}
              maxFontSizeMultiplier={1.25}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function LearningCard() {
  const { t } = useTranslation();
  const { dailyGoal, level, ttsSpeed } = useLearningPreferences();
  const { setDailyGoal, setLevel, setTtsSpeed } =
    useLearningPreferencesActions();

  return (
    <View className="rounded-3xl border-2 border-outline bg-card px-5">
      {/* Daily Goal */}
      <View className="py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
            <Icon
              as={Target}
              size={18}
              className="text-primary-container-foreground"
            />
          </View>
          <View className="flex-1">
            <Text className="font-bold">
              {t("settings.learning.dailyGoalTitle")}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {t("settings.learning.dailyGoalValue", { count: dailyGoal })}
            </Text>
          </View>
        </View>
        <ChoicePills
          value={dailyGoal}
          options={DAILY_GOALS.map((count) => ({
            value: count,
            label: t("settings.learning.cardsUnit", { count }),
          }))}
          onSelect={setDailyGoal}
        />
      </View>

      <View className="h-px bg-border" />

      {/* Target Level (A1 -> C2) */}
      <View className="py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
            <Icon
              as={GraduationCap}
              size={18}
              className="text-primary-container-foreground"
            />
          </View>
          <View className="flex-1">
            <Text className="font-bold">
              {t("settings.learning.levelTitle")}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {t(`settings.learning.levels.${level}`)}
            </Text>
          </View>
        </View>
        <ChoicePills
          compact
          value={level}
          options={LEARNING_LEVELS.map((lv) => ({ value: lv, label: lv }))}
          onSelect={setLevel}
        />
      </View>

      <View className="h-px bg-border" />

      {/* Reading / TTS Speed (0.25x -> 2x) */}
      <View className="py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
            <Icon
              as={Volume2}
              size={18}
              className="text-primary-container-foreground"
            />
          </View>
          <View className="flex-1">
            <Text className="font-bold">
              {t("settings.learning.ttsSpeedTitle")}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {`${ttsSpeed}× · ${t(getSpeedLabelKey(ttsSpeed))}`}
            </Text>
          </View>
        </View>
        {TTS_SPEED_ROWS.map((row, rowIndex) => (
          <View key={rowIndex} className={rowIndex > 0 ? "-mt-1" : undefined}>
            <ChoicePills
              compact
              value={ttsSpeed}
              options={row.map((speed) => ({
                value: speed,
                label: `${speed}×`,
              }))}
              onSelect={setTtsSpeed}
            />
          </View>
        ))}
      </View>
    </View>
  );
}
