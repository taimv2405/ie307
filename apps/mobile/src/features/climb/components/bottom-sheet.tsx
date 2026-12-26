import { X } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type BottomSheetProps = {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

/** Open for as long as it is rendered. */
export function BottomSheet({
  title,
  closeLabel,
  onClose,
  children,
}: BottomSheetProps) {
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end bg-black/50"
      >
        <Pressable
          aria-label={closeLabel}
          onPress={onClose}
          className="min-h-16 flex-1"
        />
        <View className="w-full max-w-xl shrink self-center rounded-t-[30px] border-t-2 border-outline bg-card">
          <SafeAreaView edges={["bottom"]} style={{ flexShrink: 1 }}>
            <View className="flex-row items-center gap-3 px-5 pb-2 pt-4">
              <Text role="heading" className="flex-1 text-xl font-black">
                {title}
              </Text>
              <Pressable
                role="button"
                testID="sheet-close"
                aria-label={closeLabel}
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
              >
                <Icon as={X} size={18} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerClassName="gap-4 px-5 pb-6 pt-1"
            >
              {children}
            </ScrollView>
          </SafeAreaView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
