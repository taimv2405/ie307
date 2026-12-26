import { useTranslation } from "react-i18next";
import { Modal, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type LeaveExamDialogProps = {
  timed: boolean;
  onStay: () => void;
  onSave: () => void;
  onDiscard: () => void;
};

/** Asks what to do with the answers given so far. */
export function LeaveExamDialog({
  timed,
  onStay,
  onSave,
  onDiscard,
}: LeaveExamDialogProps) {
  const { t } = useTranslation();

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onStay}
    >
      <View className="flex-1 items-center justify-center bg-black/50 p-6">
        <View
          role="alertdialog"
          aria-label={t("exam.leave.title")}
          className="w-full max-w-[340px] rounded-3xl border-2 border-outline bg-card p-6"
        >
          <Text role="heading" className="text-xl font-extrabold">
            {t("exam.leave.title")}
          </Text>
          <Text className="mb-6 mt-1.5 text-muted-foreground">
            {timed ? t("exam.leave.bodyTimed") : t("exam.leave.body")}
          </Text>
          <View className="gap-2.5">
            <Button
              testID="exam-leave-save"
              className="h-13 sm:h-13"
              onPress={onSave}
            >
              <Text>{t("exam.leave.save")}</Text>
            </Button>
            <Button
              variant="outline"
              testID="exam-leave-stay"
              className="h-13 sm:h-13"
              onPress={onStay}
            >
              <Text>{t("exam.leave.stay")}</Text>
            </Button>
            <Button
              variant="ghost"
              testID="exam-leave-discard"
              className="h-13 sm:h-13"
              onPress={onDiscard}
            >
              <Text className="text-destructive">
                {t("exam.leave.discard")}
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
