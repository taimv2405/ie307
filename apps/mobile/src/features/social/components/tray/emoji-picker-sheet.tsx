import { useTranslation } from "react-i18next";
import { Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmojiBrowser } from "./emoji-browser";

type EmojiPickerSheetProps = {
  visible: boolean;
  onPick: (emoji: string) => void;
  onClose: () => void;
};

/** Every emoji, for a reaction that is not one of the quick ones. */
export function EmojiPickerSheet({
  visible,
  onPick,
  onClose,
}: EmojiPickerSheetProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          aria-label={t("social.place.close")}
          onPress={onClose}
          className="flex-1"
        />
        <View
          testID="reaction-picker"
          className="h-[400px] w-full max-w-xl self-center rounded-t-[28px] border-t-2 border-outline bg-card px-4 pt-4"
        >
          <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
            <EmojiBrowser mode="emoji" onPick={({ emoji }) => onPick(emoji)} />
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
