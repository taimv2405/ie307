import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Modal, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { closeChatRoom } from "@/lib/social/social-api";

type EndChatDialogProps = {
  roomId: string;
  onClose: () => void;
  onEnded: () => void;
};

export function EndChatDialog({
  roomId,
  onClose,
  onEnded,
}: EndChatDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const endChat = useMutation({
    mutationFn: () => closeChatRoom(roomId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
      void queryClient.invalidateQueries({ queryKey: ["socialRoom", roomId] });
      onEnded();
    },
    onError: () => {
      onClose();
      showErrorToast(t("social.errors.closeFailed"));
    },
  });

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
          aria-label={t("social.chat.endDialog.title")}
          className="w-full max-w-[340px] rounded-3xl border-2 border-outline bg-card p-6"
        >
          <Text role="heading" className="text-xl font-extrabold">
            {t("social.chat.endDialog.title")}
          </Text>
          <Text className="mb-6 mt-1.5 text-muted-foreground">
            {t("social.chat.endDialog.body")}
          </Text>
          <View className="gap-2.5">
            <Button
              variant="destructive"
              testID="end-chat-confirm"
              className="h-13 sm:h-13"
              disabled={endChat.isPending}
              onPress={() => endChat.mutate()}
            >
              <Text>{t("social.chat.end")}</Text>
            </Button>
            <Button
              variant="outline"
              testID="end-chat-cancel"
              className="h-13 sm:h-13"
              disabled={endChat.isPending}
              onPress={onClose}
            >
              <Text>{t("social.chat.endDialog.cancel")}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
