import type { ExamSkillScore, JlptSection } from "@ie307/contracts";
import {
  BookA,
  BookOpenText,
  Headphones,
  Layers,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { toPercent } from "../score-skills";

const SECTION_META: Record<JlptSection, { icon: LucideIcon; jpLabel: string }> =
  {
    vocab: { icon: BookA, jpLabel: "文字・語彙" },
    grammar: { icon: Layers, jpLabel: "文法" },
    reading: { icon: BookOpenText, jpLabel: "読解" },
    listening: { icon: Headphones, jpLabel: "聴解" },
  };

type SkillTileProps = {
  section: JlptSection;
  questionCount: number;
  /** Missing until a question of this skill was answered. */
  score: ExamSkillScore | undefined;
  weakest: boolean;
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** Starts practice in one skill and shows how it has gone so far. */
export function SkillTile({
  section,
  questionCount,
  score,
  weakest,
  loading,
  disabled,
  onPress,
}: SkillTileProps) {
  const { t } = useTranslation();
  const { icon, jpLabel } = SECTION_META[section];
  const percent = score && toPercent(score);

  return (
    <Pressable
      role="button"
      testID={`exam-section-${section}`}
      disabled={disabled || questionCount === 0}
      onPress={onPress}
      style={{ width: "48%" }}
      className={cn(
        "grow gap-3 rounded-3xl border-2 border-b-4 bg-card p-4 active:opacity-80",
        weakest ? "border-warm" : "border-outline",
        questionCount === 0 && "opacity-50",
      )}
    >
      <View className="flex-row items-start justify-between gap-2">
        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-container">
          {loading ? (
            <ActivityIndicator size="small" />
          ) : (
            <Icon
              as={icon}
              size={22}
              className="text-primary-container-foreground"
            />
          )}
        </View>
        {weakest && (
          <View className="shrink rounded-full bg-warm-container px-2.5 py-1">
            <Text className="text-xs font-extrabold text-warm">
              {t("exam.skills.weakest")}
            </Text>
          </View>
        )}
      </View>
      <View>
        <Text className="font-extrabold">
          {t(`exam.sections.${section}.title`)}
        </Text>
        <Text className="text-sm text-muted-foreground">{jpLabel}</Text>
      </View>
      {percent === undefined ? (
        <Text className="text-sm font-extrabold text-primary">
          {t("exam.questionShort", { count: questionCount })}
        </Text>
      ) : (
        <View className="gap-1.5">
          <View className="h-2 overflow-hidden rounded-full bg-muted">
            <View
              className={cn(
                "h-full rounded-full",
                weakest ? "bg-warm" : "bg-primary",
              )}
              style={{ width: `${percent}%` }}
            />
          </View>
          <Text
            className={cn(
              "text-sm font-extrabold",
              weakest ? "text-warm" : "text-primary",
            )}
          >
            {t("exam.skills.score", { percent })}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
