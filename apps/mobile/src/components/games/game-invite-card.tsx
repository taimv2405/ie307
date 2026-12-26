// Lucian UX/UI Prompt #283 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#283

import type { GameState } from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Gamepad2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api";
import { answerGameInvite } from "@/lib/games/games-api";
import { putGame } from "@/lib/games/room-games";
import { useSecondsLeft } from "@/lib/games/use-seconds-left";
import { toAppLanguage } from "@/lib/i18n";
import { useMotionMs } from "@/lib/motion";

const SLIDE = cubicBezier(0.3, 1.3, 0.5, 1);
const slideIn = {
  from: { opacity: 0, transform: [{ translateY: -16 }, { scale: 0.95 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type GameInviteCardProps = {
  game: GameState;
  endsAt: number | null;
  myUserId: number;
  partnerName: string;
};

/** An open invitation, seen by the one who sent it or by the one who got it. */
export function GameInviteCard({
  game,
  endsAt,
  myUserId,
  partnerName,
}: GameInviteCardProps) {
  const { t, i18n } = useTranslation();
  const needsVietnamese =
    game.kind === "stones" && toAppLanguage(i18n.resolvedLanguage) !== "vi";
  const ms = useMotionMs();
  const queryClient = useQueryClient();
  const secondsLeft = useSecondsLeft(endsAt);
  const isMine = game.invitedById === myUserId;

  const answer = useMutation({
    mutationFn: (accept: boolean) => answerGameInvite(game.roomId, accept),
    onSuccess: (next) => putGame(queryClient, next),
    onError: (error) => {
      void queryClient.invalidateQueries({
        queryKey: ["roomGames", game.roomId],
      });
      showErrorToast(
        t(
          error instanceof ApiError && error.status === 503
            ? "games.errors.camera"
            : "games.errors.answer",
        ),
      );
    },
  });

  return (
    <Animated.View
      key={game.id}
      style={{
        animationName: slideIn,
        animationDuration: ms(400),
        animationTimingFunction: SLIDE,
        animationFillMode: "both",
      }}
    >
      <View
        testID="game-invite"
        accessibilityLiveRegion="polite"
        className="gap-3 rounded-3xl border-2 border-primary/30 bg-primary-container p-3.5"
      >
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-card">
            <Icon as={Gamepad2} size={20} className="text-primary" />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-extrabold text-primary-container-foreground">
              {t(`games.${game.kind}.name`)}
            </Text>
            <Text className="text-[13px] font-semibold text-primary-container-foreground">
              {isMine
                ? t("games.waiting", { name: partnerName })
                : t("games.invited", { name: partnerName })}
            </Text>
          </View>
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="text-sm font-black text-primary-container-foreground"
          >
            {secondsLeft}
          </Text>
        </View>
        {needsVietnamese && (
          <Text
            testID="game-needs-vietnamese"
            className="text-[13px] font-semibold leading-[18px] text-primary-container-foreground"
          >
            {t("games.stones.needsVietnamese")}
          </Text>
        )}
        <View className="flex-row gap-2">
          <Button
            testID="game-decline"
            variant="outline"
            className="flex-1"
            disabled={answer.isPending}
            onPress={() => answer.mutate(false)}
          >
            <Text>{t(isMine ? "games.takeBack" : "games.decline")}</Text>
          </Button>
          {!isMine && (
            <Button
              testID="game-accept"
              className="flex-1"
              disabled={answer.isPending}
              onPress={() => answer.mutate(true)}
            >
              {answer.isPending && answer.variables && (
                <ActivityIndicator size="small" color="#fff" />
              )}
              <Text>{t("games.accept")}</Text>
            </Button>
          )}
        </View>
      </View>
    </Animated.View>
  );
}
