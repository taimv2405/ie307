// Lucian UX/UI Prompt #093 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#093

import {
  type ChatPartner,
  type GameKind,
  type GameState,
  HUNT_OBJECTS,
} from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Handshake, RotateCcw, Trophy, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import Animated from "react-native-reanimated";

import { Confetti } from "@/components/confetti";
import { GameInviteCard } from "@/components/games/game-invite-card";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { usePronunciation } from "@/hooks/use-pronunciation";
import type { AuthUser } from "@/lib/auth";
import { inviteToGame } from "@/lib/games/games-api";
import { putGame, type RoomGames } from "@/lib/games/room-games";
import { toAppLanguage } from "@/lib/i18n";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { KarutaReview } from "../karuta/karuta-review";
import { RallyRecap } from "../rally/rally-recap";
import { StonesReview } from "../stones/stones-review";

const pop = {
  "0%": { opacity: 0, transform: [{ scale: 0.3 }, { rotate: "-18deg" }] },
  "100%": { opacity: 1, transform: [{ scale: 1 }, { rotate: "0deg" }] },
};

type GameResultProps = {
  game: GameState;
  /** An invitation to play again, from either side. */
  invitation: GameState | null;
  endsAt: number | null;
  record: RoomGames["record"];
  me: AuthUser;
  partner: ChatPartner;
  isChatOpen: boolean;
  onBack: () => void;
};

export function GameResult({
  game,
  invitation,
  endsAt,
  record,
  me,
  partner,
  isChatOpen,
  onBack,
}: GameResultProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const queryClient = useQueryClient();
  const myUserId = Number(me.id);
  const outcome =
    game.winnerId === null
      ? "draw"
      : game.winnerId === myUserId
        ? "won"
        : "lost";
  const getScore = (id: number) =>
    game.players.find((player) => player.id === id)?.score ?? 0;

  const playAgain = useMutation({
    mutationFn: () => inviteToGame(game.roomId, game.kind),
    onSuccess: (next) => putGame(queryClient, next),
    onError: () => showErrorToast(t("games.errors.invite")),
  });

  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-8">
        <View className="items-center gap-2">
          {outcome === "won" && <Confetti />}
          <Animated.View
            style={{
              animationName: pop,
              animationDuration: ms(700),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "both",
            }}
          >
            <View
              className={cn(
                "h-24 w-24 items-center justify-center rounded-[32px]",
                outcome === "won"
                  ? "bg-warm-container"
                  : "bg-primary-container",
              )}
            >
              <Icon
                as={outcome === "won" ? Trophy : Handshake}
                size={48}
                className={outcome === "won" ? "text-warm" : "text-primary"}
              />
            </View>
          </Animated.View>
          <Text
            role="heading"
            testID="game-outcome"
            className="mt-2 text-center text-3xl font-black"
          >
            {t(`games.result.${outcome}`)}
          </Text>
          <Text className="text-center text-muted-foreground">
            {game.endReason === "left"
              ? outcome === "won"
                ? t("games.result.partnerLeft", { name: partner.name })
                : t("games.result.youLeft")
              : t(`games.${game.kind}.resultHint.${outcome}`, {
                  name: partner.name,
                })}
          </Text>
        </View>

        <View className="flex-row items-center justify-center gap-5 rounded-3xl border-2 border-outline bg-card p-4">
          <Side
            person={me}
            label={t("social.chat.you")}
            score={getScore(myUserId)}
            kind={game.kind}
          />
          <Text className="text-lg font-black text-muted-foreground">:</Text>
          <Side
            person={partner}
            label={partner.name}
            score={getScore(partner.id)}
            kind={game.kind}
          />
        </View>
        <Text
          testID="game-record"
          className="text-center text-[13px] font-bold text-muted-foreground"
        >
          {t("games.record", { name: partner.name, ...record })}
        </Text>

        {game.karuta ? (
          <KarutaReview
            roomId={game.roomId}
            state={game.karuta}
            myUserId={myUserId}
            partnerName={partner.name}
          />
        ) : game.stones ? (
          <StonesReview
            state={game.stones}
            myUserId={myUserId}
            partnerName={partner.name}
          />
        ) : game.rally ? (
          <RallyRecap state={game.rally} myUserId={myUserId} />
        ) : (
          <WordList game={game} myUserId={myUserId} />
        )}
      </ScrollView>

      <View className="gap-2.5 border-t border-border bg-card px-4 pb-3 pt-3">
        {invitation ? (
          <GameInviteCard
            game={invitation}
            endsAt={endsAt}
            myUserId={myUserId}
            partnerName={partner.name}
          />
        ) : (
          isChatOpen && (
            <Button
              testID="game-again"
              className="h-13 sm:h-13"
              disabled={playAgain.isPending}
              onPress={() => playAgain.mutate()}
            >
              <Icon
                as={RotateCcw}
                size={18}
                className="text-primary-foreground"
              />
              <Text>{t("games.result.again")}</Text>
            </Button>
          )
        )}
        <Button
          testID="game-back"
          variant="outline"
          className="h-13 sm:h-13"
          onPress={onBack}
        >
          <Text>{t("games.result.back")}</Text>
        </Button>
      </View>
    </View>
  );
}

type SideProps = {
  person: Pick<ChatPartner, "name" | "avatarUrl" | "look">;
  label: string;
  score: number;
  kind: GameKind;
};

function Side({
  person: { name, avatarUrl, look },
  label,
  score,
  kind,
}: SideProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center gap-1">
      <UserAvatar name={name} avatarUrl={avatarUrl} look={look} size={52} />
      <Text numberOfLines={1} className="mt-2.5 text-[13px] font-extrabold">
        {label}
      </Text>
      <Text className="text-2xl font-black leading-8 text-primary">
        {score}
      </Text>
      <Text className="text-xs text-muted-foreground">
        {t(`games.${kind}.score`, { count: score })}
      </Text>
    </View>
  );
}

type WordListProps = { game: GameState; myUserId: number };

/** The words that came up, to read and hear once more. */
function WordList({ game, myUserId }: WordListProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const language = toAppLanguage(i18n.resolvedLanguage);

  const words = game.shiritori
    ? game.shiritori.words.map(({ word, reading, meaning, playerId }) => ({
        word,
        reading,
        meaning,
        playerId,
      }))
    : (game.hunt?.past ?? []).map(({ targetId, foundById }) => ({
        word: HUNT_OBJECTS[targetId].word,
        reading: HUNT_OBJECTS[targetId].reading,
        meaning: HUNT_OBJECTS[targetId][language],
        playerId: foundById,
      }));
  if (words.length === 0) {
    return null;
  }

  return (
    <View className="gap-1">
      <Text role="heading" className="mb-1 text-lg font-extrabold">
        {t("games.result.words", { count: words.length })}
      </Text>
      {words.map(({ word, reading, meaning, playerId }, index) => (
        <Pressable
          key={index}
          role="button"
          aria-label={t("games.listen", { word })}
          onPress={() => void pronounce(word)}
          className="flex-row items-center gap-3 rounded-2xl px-2 py-2.5 active:bg-muted"
        >
          <View className="min-w-0 flex-1">
            <Text className="text-base font-extrabold leading-6">
              {word}
              {reading !== word && (
                <Text className="text-[13px] font-semibold text-muted-foreground">
                  {`  ${reading}`}
                </Text>
              )}
            </Text>
            <Text
              numberOfLines={1}
              className="text-[13px] text-muted-foreground"
            >
              {meaning}
            </Text>
          </View>
          {playerId === myUserId && (
            <Text className="rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-extrabold text-primary-container-foreground">
              {t("social.chat.you")}
            </Text>
          )}
          <Icon as={Volume2} size={18} className="text-primary" />
        </Pressable>
      ))}
    </View>
  );
}
