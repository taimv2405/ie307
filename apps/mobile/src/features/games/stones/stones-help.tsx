import {
  EyeOff,
  Languages,
  LockOpen,
  type LucideIcon,
  Pickaxe,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { PadButton } from "./pad-button";
import { useStonesColors } from "./stones-colors";

const STEPS = [
  ["dig", Pickaxe],
  ["laws", Languages],
  ["falseStone", EyeOff],
  ["lock", LockOpen],
  ["wrong", XCircle],
  ["marks", Sparkles],
  ["final", Trophy],
] as const satisfies [string, LucideIcon][];

export function StonesHelp({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useStonesColors();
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
          aria-label={t("games.stones.help.close")}
          onPress={onClose}
          className="min-h-10 flex-1"
        />
        <View
          testID="stones-help"
          className="max-h-[88%] w-full max-w-xl self-center rounded-t-[30px] border-t-2"
          style={{
            backgroundColor: colors.panel,
            borderColor: colors.panelEdge,
          }}
        >
          <SafeAreaView edges={["bottom"]}>
            <ScrollView contentContainerClassName="gap-4 px-5 pb-5 pt-5">
              <Text
                role="heading"
                className="text-xl font-black"
                style={{ color: colors.ink }}
              >
                {t("games.stones.help.title")}
              </Text>
              {STEPS.map(([step, icon]) => (
                <View key={step} className="flex-row gap-3">
                  <View
                    className="h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: colors.glowSoft }}
                  >
                    <Icon as={icon} size={18} color={colors.reading} />
                  </View>
                  <Text
                    className="min-w-0 flex-1 text-[14.5px] font-semibold leading-[21px]"
                    style={{ color: colors.ink }}
                  >
                    {t(`games.stones.help.${step}`)}
                  </Text>
                </View>
              ))}
              <PadButton
                testID="stones-help-close"
                label={t("games.stones.help.close")}
                onPress={onClose}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
