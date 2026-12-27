import {
  ArrowLeftRight,
  Clock,
  Ear,
  House,
  Layers,
  type LucideIcon,
  Scale,
  Shuffle,
  XCircle,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { useKarutaColors } from "./karuta-colors";

const RULES = [
  ["listen", Ear],
  ["particle", Layers],
  ["take", ArrowLeftRight],
  ["wrong", XCircle],
  ["time", Clock],
  ["home", House],
  ["half", Shuffle],
  ["handicap", Scale],
] as const satisfies [string, LucideIcon][];

export function KarutaHelp({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useKarutaColors();
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("games.karuta.help.close")}
          onPress={onClose}
          className="min-h-10 flex-1"
        />
        <View
          testID="karuta-help"
          className="max-h-[88%] w-full max-w-xl self-center rounded-t-[30px] border-t-[5px]"
          style={{ backgroundColor: colors.strip, borderColor: colors.border }}
        >
          <SafeAreaView edges={["bottom"]}>
            <ScrollView contentContainerClassName="gap-4 px-5 pb-5 pt-5">
              <Text
                role="heading"
                className="text-xl font-black"
                style={{ color: colors.panelInk }}
              >
                {t("games.karuta.help.title")}
              </Text>
              {RULES.map(([rule, icon]) => (
                <View key={rule} className="flex-row gap-3">
                  <View
                    className="h-9 w-9 items-center justify-center rounded-md"
                    style={{ backgroundColor: colors.quiet }}
                  >
                    <Icon as={icon} size={18} color={colors.crimson} />
                  </View>
                  <Text
                    className="min-w-0 flex-1 text-[15px] font-semibold leading-[22px]"
                    style={{ color: colors.panelInk }}
                  >
                    {t(`games.karuta.help.${rule}`)}
                  </Text>
                </View>
              ))}
              <Button testID="karuta-help-close" onPress={onClose}>
                <Text>{t("games.karuta.help.close")}</Text>
              </Button>
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
