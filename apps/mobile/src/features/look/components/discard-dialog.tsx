import { useTranslation } from "react-i18next";
import { Modal, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type DiscardDialogProps = { onKeep: () => void; onDiscard: () => void };

export function DiscardDialog({ onKeep, onDiscard }: DiscardDialogProps) {
  const { t } = useTranslation();

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onKeep}
    >
      <View className="flex-1 items-center justify-center bg-black/50 p-6">
        <View
          role="alertdialog"
          aria-label={t("look.discard.title")}
          className="w-full max-w-[340px] rounded-3xl border-2 border-outline bg-card p-6"
        >
          <Text role="heading" className="text-xl font-extrabold">
            {t("look.discard.title")}
          </Text>
          <Text className="mb-6 mt-1.5 text-muted-foreground">
            {t("look.discard.body")}
          </Text>
          <View className="gap-2.5">
            <Button
              variant="destructive"
              testID="look-discard"
              className="h-13 sm:h-13"
              onPress={onDiscard}
            >
              <Text>{t("look.discard.confirm")}</Text>
            </Button>
            <Button variant="outline" className="h-13 sm:h-13" onPress={onKeep}>
              <Text>{t("look.discard.keep")}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
