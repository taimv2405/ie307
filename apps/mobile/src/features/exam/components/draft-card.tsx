import { ChevronRight, History } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { ExamDraft } from "@/lib/exam/exam-session";

import { formatDuration } from "../format";

type DraftCardProps = {
  draft: ExamDraft;
  disabled: boolean;
  onPress: () => void;
};

/** Leads back to an exam that was left halfway. */
export function DraftCard({
  draft: { session, progress },
  disabled,
  onPress,
}: DraftCardProps) {
  const { t } = useTranslation();
  const facts = [
    session.paperTitle || t(`exam.modes.${session.mode}`),
    t("exam.draft.answered", {
      done: Object.keys(progress.answers).length,
      total: session.questions.length,
    }),
  ];
  if (session.timeLimitSec !== null) {
    const left = session.timeLimitSec - progress.spentSec;
    facts.push(t("exam.draft.timeLeft", { time: formatDuration(left) }));
  }

  return (
    <Pressable
      role="button"
      testID={`exam-draft-${session.id}`}
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-3.5 rounded-3xl bg-primary-container p-4 active:opacity-80"
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary">
        <Icon as={History} size={24} className="text-primary-foreground" />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-extrabold text-primary-container-foreground">
          {t("exam.draft.title")}
        </Text>
        <Text className="text-sm font-semibold text-primary-container-foreground">
          {facts.join(" · ")}
        </Text>
      </View>
      <Icon
        as={ChevronRight}
        size={22}
        className="text-primary-container-foreground"
      />
    </Pressable>
  );
}
