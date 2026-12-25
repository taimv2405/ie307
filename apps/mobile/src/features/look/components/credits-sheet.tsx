import { X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Linking, Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { CREDITS } from "../credits";

type CreditsSheetProps = { visible: boolean; onClose: () => void };

export function CreditsSheet({ visible, onClose }: CreditsSheetProps) {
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
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("look.close")}
          onPress={onClose}
          className="h-[18%]"
        />
        <View className="w-full max-w-xl flex-1 self-center rounded-t-[30px] border-t-2 border-outline bg-card">
          <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
            <View className="flex-row items-center justify-between px-5 pb-1 pt-4">
              <Text role="heading" className="text-xl font-black">
                {t("look.credits.title")}
              </Text>
              <Pressable
                role="button"
                aria-label={t("look.close")}
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
              >
                <Icon as={X} size={18} />
              </Pressable>
            </View>
            <ScrollView contentContainerClassName="gap-1 px-5 pb-6">
              <Text className="pb-2 text-sm text-muted-foreground">
                {t("look.credits.body")}
              </Text>
              {CREDITS.map(({ work, artist, license, url }) => (
                <Pressable
                  key={url}
                  role="link"
                  onPress={() => void Linking.openURL(url)}
                  className="border-b border-border py-2.5 active:opacity-75"
                >
                  <Text className="text-sm font-extrabold">{work}</Text>
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {artist} · {license}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
