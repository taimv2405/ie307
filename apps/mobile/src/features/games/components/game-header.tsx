import {
  type ChatPartner,
  type GameState,
  HUNT_ROUNDS,
} from "@ie307/contracts";
import { Heart, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import type { AuthUser } from "@/lib/auth";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { TurnTimer } from "./turn-timer";

type Person = Pick<ChatPartner, "name" | "avatarUrl" | "look">;

type GameHeaderProps = {
  game: GameState;
  endsAt: number | null;
  me: AuthUser;
  partner: ChatPartner;
  onLeave: () => void;
};

/** Both players with what they have left or won, and the clock between them. */
export function GameHeader({
  game,
  endsAt,
  me,
  partner,
  onLeave,
}: GameHeaderProps) {
  const { t } = useTranslation();
  const { shiritori, hunt, karuta, stones, rally } = game;
  const turnId = shiritori?.turnId ?? stones?.turnId ?? rally?.activeId;
  const isReveal = (hunt ?? rally)?.phase === "reveal";
  const isPaused =
    isReveal || stones?.phase === "closing" || karuta?.phase === "result";

  return (
    <View className="gap-2 border-b border-border bg-card px-3 pb-3 pt-2">
      <View className="flex-row items-center justify-between">
        <Pressable
          role="button"
          testID="game-leave"
          aria-label={t("games.leave.title")}
          onPress={onLeave}
          className="h-11 w-11 items-center justify-center rounded-full active:bg-muted"
        >
          <Icon as={X} size={22} />
        </Pressable>
        <Text role="heading" className="text-base font-black">
          {t(`games.${game.kind}.name`)}
        </Text>
        <View className="h-11 w-11 items-center justify-center">
          {hunt && (
            <Text
              testID="hunt-round"
              aria-label={t("games.hunt.round", {
                round: hunt.round,
                total: HUNT_ROUNDS,
              })}
              className="text-xs font-extrabold text-muted-foreground"
            >
              {hunt.round}/{HUNT_ROUNDS}
            </Text>
          )}
        </View>
      </View>
      <View className="flex-row items-center justify-between">
        <PlayerBadge
          game={game}
          playerId={Number(me.id)}
          person={{
            name: me.name,
            avatarUrl: me.avatarUrl,
            look: me.look,
          }}
          label={t("social.chat.you")}
          isActive={!turnId || isReveal || turnId === Number(me.id)}
        />
        <TurnTimer endsAt={isPaused ? null : endsAt} totalMs={game.turnMs} />
        <PlayerBadge
          game={game}
          playerId={partner.id}
          person={partner}
          label={partner.name}
          isActive={!turnId || isReveal || turnId === partner.id}
          isRight
        />
      </View>
    </View>
  );
}

const beat = {
  "0%": { transform: [{ scale: 1 }] },
  "40%": { transform: [{ scale: 1.35 }] },
  "100%": { transform: [{ scale: 1 }] },
};

type PlayerBadgeProps = {
  game: GameState;
  playerId: number;
  person: Person;
  label: string;
  isActive: boolean;
  isRight?: boolean;
};

function PlayerBadge({
  game,
  playerId,
  person,
  label,
  isActive,
  isRight = false,
}: PlayerBadgeProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const player = game.players.find(({ id }) => id === playerId);
  if (!player) return null;
  const goal = game.rally?.sides.find(
    (side) => side.playerId === playerId,
  )?.goal;

  return (
    <View
      className={cn(
        "w-[38%] items-center gap-2.5",
        isRight ? "flex-row-reverse" : "flex-row",
        !isActive && "opacity-45",
      )}
    >
      <View
        className={cn(
          "rounded-full border-[3px] p-0.5",
          isActive ? "border-primary" : "border-transparent",
        )}
      >
        <UserAvatar {...person} size={46} />
      </View>
      <View className={cn("min-w-0 flex-1", isRight && "items-end")}>
        <Text numberOfLines={1} className="text-[13px] font-extrabold">
          {label}
        </Text>
        {game.kind === "shiritori" ? (
          <View
            role="img"
            aria-label={t("games.shiritori.lives", { count: player.lives })}
            className="mt-1 flex-row gap-1"
          >
            {[1, 2, 3].map((life) => {
              const isLeft = life <= player.lives;
              return (
                <Icon
                  key={life}
                  as={Heart}
                  size={15}
                  strokeWidth={2.5}
                  fill={isLeft ? "currentColor" : "none"}
                  className={isLeft ? "text-destructive" : "text-outline"}
                />
              );
            })}
          </View>
        ) : (
          <Animated.View
            key={player.score}
            style={{
              animationName: player.score > 0 ? beat : undefined,
              animationDuration: ms(500),
              animationTimingFunction: LUCIAN_SPRING,
            }}
          >
            <Text
              testID={`score-${playerId}`}
              numberOfLines={1}
              adjustsFontSizeToFit={game.kind === "karuta"}
              className="text-xl font-black leading-7 text-primary"
            >
              {game.kind === "karuta"
                ? t("games.karuta.left", { count: player.score })
                : player.score}
              {goal && (
                <Text className="text-sm font-extrabold text-muted-foreground">
                  {`/${goal}`}
                </Text>
              )}
            </Text>
          </Animated.View>
        )}
      </View>
    </View>
  );
}
