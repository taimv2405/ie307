// Lucian UX/UI Prompt #344 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#344

import { GAME_KINDS, type GameKind } from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Drama,
  Ear,
  MessagesSquare,
  Pickaxe,
  X,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { inviteToGame } from "@/lib/games/games-api";
import { putGame, type RoomGames } from "@/lib/games/room-games";
import { toAppLanguage } from "@/lib/i18n";

export const GAME_ICONS = {
  shiritori: MessagesSquare,
  hunt: Camera,
  karuta: Ear,
  stones: Pickaxe,
  rally: Drama,
} as const;

type GameSheetProps = {
  roomId: string;
  partnerName: string;
  record: RoomGames["record"] | undefined;
  onClose: () => void;
};

export function GameSheet({
  roomId,
  partnerName,
  record,
  onClose,
}: GameSheetProps) {
  const { t, i18n } = useTranslation();
  const readsVietnamese = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const queryClient = useQueryClient();
  const invite = useMutation({
    mutationFn: (kind: GameKind) => inviteToGame(roomId, kind),
    onSuccess: (game) => {
      putGame(queryClient, game);
      onClose();
    },
    onError: () => {
      onClose();
      showErrorToast(t("games.errors.invite"));
    },
  });
  const played = record && record.wins + record.losses + record.draws > 0;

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
          aria-label={t("games.close")}
          onPress={onClose}
          className="min-h-10 flex-1"
        />
        <View
          testID="game-sheet"
          className="max-h-[88%] w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card"
        >
          <SafeAreaView edges={["bottom"]}>
            <ScrollView contentContainerClassName="gap-3 px-5 pb-5 pt-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="min-w-0 flex-1">
                  <Text role="heading" className="text-xl font-black">
                    {t("games.pick")}
                  </Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {played
                      ? t("games.record", { name: partnerName, ...record })
                      : t("games.firstTime", { name: partnerName })}
                  </Text>
                </View>
                <Pressable
                  role="button"
                  aria-label={t("games.close")}
                  onPress={onClose}
                  className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
                >
                  <Icon as={X} size={18} />
                </Pressable>
              </View>

              {GAME_KINDS.filter(
                (kind) => kind !== "stones" || readsVietnamese,
              ).map((kind) => (
                <View
                  key={kind}
                  className="gap-3 rounded-3xl border-2 border-outline p-4"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-container">
                      <Icon
                        as={GAME_ICONS[kind]}
                        size={24}
                        className="text-primary-container-foreground"
                      />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="text-base font-black">
                        {t(`games.${kind}.name`)}
                      </Text>
                      <Text className="text-[13px] leading-[19px] text-muted-foreground">
                        {t(`games.${kind}.rules`)}
                      </Text>
                    </View>
                  </View>
                  <Button
                    testID={`game-invite-${kind}`}
                    disabled={invite.isPending}
                    onPress={() => invite.mutate(kind)}
                  >
                    {invite.isPending && invite.variables === kind && (
                      <ActivityIndicator size="small" color="#fff" />
                    )}
                    <Text>{t("games.invite")}</Text>
                  </Button>
                </View>
              ))}

              <Text className="text-center text-[11px] leading-4 text-muted-foreground">
                {t("games.credit")}
              </Text>
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
