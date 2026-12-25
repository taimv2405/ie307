import type { MaryHaunting, MaryState } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { DoorOpen, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppSwitch } from "@/components/app-switch";
import { HauntingPicker } from "@/components/mary/haunting-picker";
import { NightTheme } from "@/components/mary/night-theme";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { chooseHaunting } from "@/lib/mary/mary-api";
import { putMary } from "@/lib/mary/mary-games";
import { useMarySettings } from "@/lib/mary/mary-settings";

import { NightButton } from "./night-button";

type MenuSheetProps = {
  game: MaryState;
  onClose: () => void;
  onLeave: () => void;
};

export function MenuSheet({ game, onClose, onLeave }: MenuSheetProps) {
  const { t } = useTranslation();
  const hasQuietHours = useMarySettings((s) => s.hasQuietHours);
  const { setQuietHours, setHaunting } = useMarySettings((s) => s.actions);

  const change = useMutation({
    mutationFn: (haunting: MaryHaunting) =>
      chooseHaunting(game.roomId, haunting),
    onSuccess: (next) => {
      putMary(next);
      setHaunting(next.me.haunting);
    },
    onError: () => showErrorToast(t("games.errors.action")),
  });
  const haunting = change.isPending ? change.variables : game.me.haunting;

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <NightTheme
        haunting={haunting}
        className="flex-1 justify-end bg-black/60"
      >
        <Pressable
          aria-label={t("games.close")}
          onPress={onClose}
          className="min-h-10 flex-1"
        />
        <View
          testID="mary-menu-sheet"
          className="max-h-[88%] w-full max-w-xl self-center rounded-t-[30px] border-t border-outline bg-card"
        >
          <SafeAreaView edges={["bottom"]}>
            <ScrollView contentContainerClassName="gap-5 px-5 pb-5 pt-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text role="heading" className="text-xl font-black">
                  {t("mary.name")}
                </Text>
                <Pressable
                  role="button"
                  testID="mary-menu-close"
                  aria-label={t("games.close")}
                  onPress={onClose}
                  className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-70"
                >
                  <Icon as={X} size={18} />
                </Pressable>
              </View>
              <HauntingPicker
                value={haunting}
                isDisabled={change.isPending}
                onChange={(next) => {
                  if (next !== game.me.haunting) change.mutate(next);
                }}
              />
              {game.pace === "slow" && (
                <View className="flex-row items-center gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="font-extrabold">
                      {t("mary.menu.quiet")}
                    </Text>
                    <Text className="text-[13px] leading-[18px] text-muted-foreground">
                      {t("mary.menu.quietHint")}
                    </Text>
                  </View>
                  <AppSwitch
                    testID="mary-quiet"
                    label={t("mary.menu.quiet")}
                    checked={hasQuietHours}
                    onChange={setQuietHours}
                  />
                </View>
              )}
              <NightButton
                testID="mary-leave"
                variant="outline"
                label={t("games.leave.confirm")}
                icon={<Icon as={DoorOpen} size={18} />}
                onPress={onLeave}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </NightTheme>
    </Modal>
  );
}
