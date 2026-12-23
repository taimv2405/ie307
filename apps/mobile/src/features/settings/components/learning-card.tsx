import {
  GraduationCap,
  Minus,
  Plus,
  Target,
  Volume2,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  DAILY_GOAL_MAX,
  DAILY_GOAL_MIN,
  LEARNING_LEVELS,
  TTS_SPEEDS,
  type TtsSpeed,
  useLearningPreferences,
  useLearningPreferencesActions,
} from "@/lib/learning/preferences";
import { cn } from "@/lib/utils";

function getSpeedLabelKey(speed: TtsSpeed) {
  if (speed <= 0.5) return "settings.learning.speeds.verySlow" as const;
  if (speed < 1) return "settings.learning.speeds.slow" as const;
  if (speed === 1) return "settings.learning.speeds.normal" as const;
  if (speed <= 1.5) return "settings.learning.speeds.fast" as const;
  return "settings.learning.speeds.veryFast" as const;
}

type StepperRowProps = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  valueLabel: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  testIDPrefix: string;
};

function StepperRow({
  icon,
  title,
  subtitle,
  valueLabel,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  testIDPrefix,
}: StepperRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-4">
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
          <Icon
            as={icon}
            size={18}
            className="text-primary-container-foreground"
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-bold" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View className="w-[126px] flex-row items-center rounded-full bg-primary-container p-1">
        <Pressable
          role="button"
          testID={`${testIDPrefix}-decrease`}
          aria-label={`${title} -`}
          disabled={!canDecrease}
          hitSlop={6}
          onPress={onDecrease}
          className={cn(
            "h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm shadow-black/10",
            canDecrease ? "active:scale-95 active:opacity-75" : "opacity-40",
          )}
        >
          <Icon as={Minus} size={14} className="text-primary" />
        </Pressable>

        <Text
          testID={`${testIDPrefix}-value`}
          className="flex-1 text-center text-sm font-extrabold text-primary-container-foreground"
          maxFontSizeMultiplier={1.2}
        >
          {valueLabel}
        </Text>

        <Pressable
          role="button"
          testID={`${testIDPrefix}-increase`}
          aria-label={`${title} +`}
          disabled={!canIncrease}
          hitSlop={6}
          onPress={onIncrease}
          className={cn(
            "h-8 w-8 items-center justify-center rounded-full bg-card shadow-sm shadow-black/10",
            canIncrease ? "active:scale-95 active:opacity-75" : "opacity-40",
          )}
        >
          <Icon as={Plus} size={14} className="text-primary" />
        </Pressable>
      </View>
    </View>
  );
}

export function LearningCard() {
  const { t } = useTranslation();
  const { dailyGoal, level, ttsSpeed } = useLearningPreferences();
  const { stepDailyGoal, stepLevel, stepTtsSpeed } =
    useLearningPreferencesActions();

  const levelIdx = LEARNING_LEVELS.indexOf(level);
  const speedIdx = TTS_SPEEDS.indexOf(ttsSpeed);

  return (
    <View className="rounded-3xl border-2 border-outline bg-card px-5">
      <StepperRow
        icon={Target}
        title={t("settings.learning.dailyGoalTitle")}
        subtitle={t("settings.learning.dailyGoalValue", { count: dailyGoal })}
        valueLabel={String(dailyGoal)}
        canDecrease={dailyGoal > DAILY_GOAL_MIN}
        canIncrease={dailyGoal < DAILY_GOAL_MAX}
        onDecrease={() => stepDailyGoal(-1)}
        onIncrease={() => stepDailyGoal(1)}
        testIDPrefix="daily-goal"
      />

      <View className="h-px bg-border" />

      <StepperRow
        icon={GraduationCap}
        title={t("settings.learning.levelTitle")}
        subtitle={t(`settings.learning.levels.${level}`)}
        valueLabel={level}
        canDecrease={levelIdx > 0}
        canIncrease={levelIdx < LEARNING_LEVELS.length - 1}
        onDecrease={() => stepLevel(-1)}
        onIncrease={() => stepLevel(1)}
        testIDPrefix="target-level"
      />

      <View className="h-px bg-border" />

      <StepperRow
        icon={Volume2}
        title={t("settings.learning.ttsSpeedTitle")}
        subtitle={t(getSpeedLabelKey(ttsSpeed))}
        valueLabel={`${ttsSpeed}×`}
        canDecrease={speedIdx > 0}
        canIncrease={speedIdx < TTS_SPEEDS.length - 1}
        onDecrease={() => stepTtsSpeed(-1)}
        onIncrease={() => stepTtsSpeed(1)}
        testIDPrefix="tts-speed"
      />
    </View>
  );
}
