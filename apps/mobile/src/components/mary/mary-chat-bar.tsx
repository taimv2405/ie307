import type { MaryState } from "@ie307/contracts";
import { router, useIsFocused } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useRoomMary } from "@/lib/mary/mary-games";
import { getStage, type MaryStage } from "@/lib/mary/mary-stage";

import { CallerPicture } from "./caller-picture";
import { MaryInviteCard } from "./mary-invite-card";
import { NightTheme } from "./night-theme";
import { TimeLeft } from "./time-left";

const NOTHING_PICKED_UP: ReadonlySet<string> = new Set();

const NEEDS = {
  invited: "waiting",
  ringing: "ringing",
  listening: "ringing",
  behind: "behind",
  searching: "behind",
  reveal: "reveal",
  placing: "placing",
  waiting: "waiting",
  over: "over",
} as const satisfies Record<MaryStage, string>;

function openMary(roomId: string) {
  router.push({ pathname: "/mary/[roomId]", params: { roomId } });
}

type MaryChatBarProps = { roomId: string; partnerName: string };

export function MaryChatBar({ roomId, partnerName }: MaryChatBarProps) {
  const { entry } = useRoomMary(roomId);
  const isFocused = useIsFocused();
  const game = entry?.game;

  const [invitedId, setInvitedId] = useState<string | null>(null);
  if (game?.status === "invited" && invitedId !== game.id) {
    setInvitedId(game.id);
  }
  const hasStarted = game?.status === "playing" && invitedId === game.id;
  useEffect(() => {
    if (!hasStarted || !isFocused) return;
    openMary(roomId);
    return () => setInvitedId(null);
  }, [hasStarted, isFocused, roomId]);

  if (!entry) return null;
  if (entry.game.status === "invited") {
    return (
      <View className="border-b border-border bg-card px-3 py-2.5">
        <MaryInviteCard entry={entry} partnerName={partnerName} />
      </View>
    );
  }
  if (entry.game.status === "finished" && entry.game.me.hasSeenEnd) {
    return null;
  }
  return (
    <RunningBar
      game={entry.game}
      endsAt={entry.endsAt ?? entry.lookEndsAt}
      partnerName={partnerName}
    />
  );
}

type RunningBarProps = {
  game: MaryState;
  endsAt: number | null;
  partnerName: string;
};

function RunningBar({ game, endsAt, partnerName }: RunningBarProps) {
  const { t } = useTranslation();
  const { me, partner, roomId } = game;
  const stage = getStage(game, NOTHING_PICKED_UP);
  const need = NEEDS[stage];

  return (
    <NightTheme haunting={me.haunting}>
      <Pressable
        role="button"
        testID="mary-bar"
        onPress={() => openMary(roomId)}
        className="flex-row items-center gap-3 border-b border-outline bg-card px-4 py-2 active:opacity-85"
      >
        <CallerPicture
          haunting={me.haunting}
          height={me.haunting === "ghost" ? 42 : 32}
        />
        <View className="min-w-0 flex-1">
          <Text
            testID={`mary-bar-${need}`}
            className="text-sm font-black leading-5"
          >
            {t(`mary.bar.${need}`, { name: partnerName })}
          </Text>
          {game.status === "playing" && (
            <Text className="text-xs font-semibold leading-4 text-muted-foreground">
              {t("mary.bar.distances", {
                mine: me.distance,
                theirs: partner.distance,
                name: partnerName,
              })}
            </Text>
          )}
        </View>
        {game.status === "playing" && (
          <TimeLeft endsAt={endsAt} className="text-xs text-warm" />
        )}
        <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
      </Pressable>
    </NightTheme>
  );
}
