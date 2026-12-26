import { useTranslation } from "react-i18next";
import { Modal, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type LeaveGameDialogProps = { onStay: () => void; onLeave: () => void };

export function LeaveGameDialog({ onStay, onLeave }: LeaveGameDialogProps) {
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
          aria-label={t("games.leave.title")}
          className="w-full max-w-[340px] rounded-3xl border-2 border-outline bg-card p-6"
        >
          <Text role="heading" className="text-xl font-extrabold">
            {t("games.leave.title")}
          </Text>
          <Text className="mb-6 mt-1.5 text-muted-foreground">
            {t("games.leave.body")}
          </Text>
          <View className="gap-2.5">
            <Button
              testID="game-stay"
              className="h-13 sm:h-13"
              onPress={onStay}
            >
              <Text>{t("games.leave.stay")}</Text>
            </Button>
            <Button
              testID="game-leave-confirm"
              variant="outline"
              className="h-13 sm:h-13"
              onPress={onLeave}
            >
              <Text>{t("games.leave.confirm")}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
