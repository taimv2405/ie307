import type { AnswerMaryInviteRequest } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { answerMaryInvite } from "@/lib/mary/mary-api";
import { type MaryEntry, putMary } from "@/lib/mary/mary-games";
import { useMarySettings } from "@/lib/mary/mary-settings";

import { CallerPicture } from "./caller-picture";
import { HauntingPicker } from "./haunting-picker";
import { NightTheme } from "./night-theme";
import { TimeLeft } from "./time-left";

type MaryInviteCardProps = {
  entry: MaryEntry;
  partnerName: string;
  onGone?: () => void;
};

export function MaryInviteCard({
  entry: { game, endsAt },
  partnerName,
  onGone,
}: MaryInviteCardProps) {
  const { t } = useTranslation();
  const isMine = game.invitedById === game.me.id;
  const saved = useMarySettings((s) => s.haunting);
  const { setHaunting } = useMarySettings((s) => s.actions);
  const [picked, setPicked] = useState(saved);
  const haunting = isMine ? game.me.haunting : picked;

  const answer = useMutation({
    mutationFn: (body: AnswerMaryInviteRequest) =>
      answerMaryInvite(game.roomId, body),
    onSuccess: (next, body) => {
      if (body.accept) setHaunting(body.haunting);
      putMary(next);
      if (next.status === "cancelled") onGone?.();
    },
    onError: () => showErrorToast(t("games.errors.answer")),
  });

  return (
    <NightTheme
      testID="mary-invite"
      haunting={haunting}
      accessibilityLiveRegion="polite"
      className="gap-3 rounded-3xl border border-outline bg-card p-3.5"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-14 w-11 items-center justify-center">
          <CallerPicture
            haunting={haunting}
            height={haunting === "ghost" ? 56 : 42}
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-black leading-6">{t("mary.name")}</Text>
          <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
            {t(isMine ? "games.waiting" : `mary.invite.${game.pace}`, {
              name: partnerName,
            })}
          </Text>
        </View>
        <TimeLeft endsAt={endsAt} className="text-warm" />
      </View>
      {!isMine && <HauntingPicker value={picked} onChange={setPicked} />}
      <View className="flex-row gap-2">
        <Button
          testID="mary-decline"
          variant="outline"
          className="flex-1"
          disabled={answer.isPending}
          onPress={() => answer.mutate({ accept: false })}
        >
          <Text>{t(isMine ? "games.takeBack" : "games.decline")}</Text>
        </Button>
        {!isMine && (
          <Button
            testID="mary-accept"
            className="flex-1"
            disabled={answer.isPending}
            onPress={() => answer.mutate({ accept: true, haunting: picked })}
          >
            {answer.isPending && (
              <ActivityIndicator size="small" color="#fff" />
            )}
            <Text>{t("games.accept")}</Text>
          </Button>
        )}
      </View>
    </NightTheme>
  );
}
