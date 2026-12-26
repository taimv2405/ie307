import { useTranslation } from "react-i18next";
import { Modal, View } from "react-native";

import { showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useBlockLearner } from "@/lib/safety/use-blocks";

type BlockDialogProps = {
  userId: number;
  name: string;
  onClose: () => void;
  onBlocked: () => void;
};

export function BlockDialog({
  userId,
  name,
  onClose,
  onBlocked,
}: BlockDialogProps) {
  const { t } = useTranslation();
  const block = useBlockLearner();

  function confirm() {
    block.mutate(userId, {
      onSuccess: () => {
        showInfoToast(t("safety.blocked", { name }), t("safety.blockedHint"));
        onBlocked();
      },
    });
  }

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 p-6">
        <View
          role="alertdialog"
          aria-label={t("safety.blockDialog.title", { name })}
          className="w-full max-w-[340px] rounded-3xl border-2 border-outline bg-card p-6"
        >
          <Text role="heading" className="text-xl font-extrabold">
            {t("safety.blockDialog.title", { name })}
          </Text>
          <Text className="mb-5 mt-1.5 text-muted-foreground">
            {t("safety.blockDialog.body", { name })}
          </Text>
          {block.isError && (
            <Text
              role="alert"
              className="mb-3 text-sm font-bold text-destructive"
            >
              {t("safety.blockFailed")}
            </Text>
          )}
          <View className="gap-2.5">
            <Button
              variant="destructive"
              testID="block-confirm"
              className="h-13 sm:h-13"
              disabled={block.isPending}
              onPress={confirm}
            >
              <Text>{t("safety.block")}</Text>
            </Button>
            <Button
              variant="outline"
              testID="block-cancel"
              className="h-13 sm:h-13"
              disabled={block.isPending}
              onPress={onClose}
            >
              <Text>{t("safety.blockDialog.cancel")}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
