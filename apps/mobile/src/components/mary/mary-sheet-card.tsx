import type { MaryPace } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Hourglass, Zap } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { inviteToMary } from "@/lib/mary/mary-api";
import { putMary, useRoomMary } from "@/lib/mary/mary-games";
import { useMarySettings } from "@/lib/mary/mary-settings";

import { CallerPicture } from "./caller-picture";
import { HauntingPicker } from "./haunting-picker";
import { NightSky } from "./night-sky";
import { NightTheme } from "./night-theme";

const PACES: { pace: MaryPace; icon: typeof Zap }[] = [
  { pace: "live", icon: Zap },
  { pace: "slow", icon: Hourglass },
];

type MarySheetCardProps = { roomId: string; onClose: () => void };

export function MarySheetCard({ roomId, onClose }: MarySheetCardProps) {
  const { t } = useTranslation();
  const { entry } = useRoomMary(roomId);
  const haunting = useMarySettings((s) => s.haunting);
  const { setHaunting } = useMarySettings((s) => s.actions);
  const isPlaying = entry?.game.status === "playing";

  const invite = useMutation({
    mutationFn: (pace: MaryPace) => inviteToMary(roomId, { pace, haunting }),
    onSuccess: (game) => {
      putMary(game);
      onClose();
    },
    onError: () => {
      onClose();
      showErrorToast(t("games.errors.invite"));
    },
  });

  return (
    <NightTheme
      testID="mary-card"
      haunting={haunting}
      className="overflow-hidden rounded-3xl bg-background"
    >
      <NightSky haunting={haunting} hasMoon={false} />
      <View className="gap-3 p-4">
        <View className="flex-row items-center gap-3">
          <View className="h-24 w-16 items-center justify-center">
            <CallerPicture
              haunting={haunting}
              height={haunting === "ghost" ? 100 : 64}
            />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-lg font-black leading-7">
              {t("mary.name")}
            </Text>
            <Text className="text-[13px] leading-[19px] text-muted-foreground">
              {t("mary.rules")}
            </Text>
          </View>
        </View>
        {isPlaying ? (
          <Button
            testID="mary-open"
            onPress={() => {
              onClose();
              router.push({ pathname: "/mary/[roomId]", params: { roomId } });
            }}
          >
            <Text>{t("mary.openGame")}</Text>
          </Button>
        ) : (
          <>
            <HauntingPicker value={haunting} onChange={setHaunting} />
            <View className="flex-row gap-2">
              {PACES.map(({ pace, icon }) => (
                <Pressable
                  key={pace}
                  role="button"
                  testID={`mary-invite-${pace}`}
                  disabled={invite.isPending}
                  onPress={() => invite.mutate(pace)}
                  className="min-w-0 flex-1 gap-0.5 rounded-2xl border-b-4 border-primary-edge bg-primary px-3 py-2.5 active:opacity-85"
                >
                  <View className="flex-row items-center gap-1.5">
                    {invite.isPending && invite.variables === pace ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Icon
                        as={icon}
                        size={16}
                        className="text-primary-foreground"
                      />
                    )}
                    <Text className="shrink font-extrabold leading-6 text-primary-foreground">
                      {t(`mary.pace.${pace}.name`)}
                    </Text>
                  </View>
                  <Text className="text-xs leading-4 text-primary-foreground">
                    {t(`mary.pace.${pace}.hint`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </View>
    </NightTheme>
  );
}
