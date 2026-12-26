import type { ChatPartner, MaryPlaceId, MaryState } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { CallerPicture } from "@/components/mary/caller-picture";
import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import type { AuthUser } from "@/lib/auth";
import type { RoomGames } from "@/lib/games/room-games";
import { inviteToMary } from "@/lib/mary/mary-api";
import { putMary } from "@/lib/mary/mary-games";
import { cn } from "@/lib/utils";

import { NightButton } from "./night-button";
import { DistanceText } from "./night-map";
import { PlaceWord } from "./place-word";

type OverPanelProps = {
  game: MaryState;
  me: AuthUser;
  partner: ChatPartner;
  record: RoomGames["record"] | undefined;
  canPlayAgain: boolean;
  map: React.ReactNode;
  onBack: () => void;
};

export function OverPanel({
  game,
  me,
  partner,
  record,
  canPlayAgain,
  map,
  onBack,
}: OverPanelProps) {
  const { t } = useTranslation();
  const outcome =
    game.winnerId === null
      ? "draw"
      : game.winnerId === game.me.id
        ? "won"
        : "lost";
  const words = [
    ...new Set<MaryPlaceId>(
      [...game.me.calls, ...game.partner.calls].map(({ placeId }) => placeId),
    ),
  ];
  const reason =
    game.endReason === "left"
      ? outcome === "won"
        ? t("games.result.partnerLeft", { name: partner.name })
        : t("games.result.youLeft")
      : game.endReason === "farther"
        ? t(`mary.over.farther.${outcome === "won" ? "won" : "lost"}`, {
            name: partner.name,
          })
        : game.me.isCaught && game.partner.isCaught
          ? t(`mary.over.both.${outcome}`, { name: partner.name })
          : game.me.isCaught
            ? t(`mary.over.caught.${game.me.haunting}`)
            : game.partner.isCaught
              ? t(`mary.over.theyCaught.${game.partner.haunting}`, {
                  name: partner.name,
                })
              : t("mary.over.draw");

  const again = useMutation({
    mutationFn: () =>
      inviteToMary(game.roomId, {
        pace: game.pace,
        haunting: game.me.haunting,
      }),
    onSuccess: putMary,
    onError: () => showErrorToast(t("games.errors.invite")),
  });

  return (
    <View testID="mary-over" className="flex-1">
      <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-2">
        <View className="items-center gap-1">
          <CallerPicture haunting={game.me.haunting} height={104} />
          <Text
            role="heading"
            testID="mary-result"
            className="mt-2 text-center text-3xl font-black leading-10"
          >
            {t(`mary.over.${outcome}`)}
          </Text>
          <Text className="text-center leading-6 text-muted-foreground">
            {reason}
          </Text>
        </View>

        <View className="flex-row gap-2.5">
          {[
            { side: game.me, person: me, label: t("social.chat.you") },
            { side: game.partner, person: partner, label: partner.name },
          ].map(({ side, person, label }) => (
            <View
              key={side.id}
              className={cn(
                "min-w-0 flex-1 items-center gap-1 rounded-3xl border bg-card px-3 pb-3 pt-5",
                side.id === game.winnerId ? "border-warm" : "border-outline",
              )}
            >
              <UserAvatar
                name={person.name}
                avatarUrl={person.avatarUrl}
                look={person.look}
                size={44}
              />
              <Text numberOfLines={1} className="mt-2 text-sm font-extrabold">
                {label}
              </Text>
              <Text className="text-center text-[13px] font-bold leading-[18px] text-warm">
                {t("mary.over.score", { count: side.score })}
              </Text>
              <DistanceText
                distance={side.distance}
                className="text-center text-xs leading-4 text-muted-foreground"
              />
            </View>
          ))}
        </View>
        {record && (
          <Text className="text-center text-[13px] font-bold leading-[18px] text-muted-foreground">
            {t("games.record", { name: partner.name, ...record })}
          </Text>
        )}

        {map}

        {words.length > 0 && (
          <View className="gap-1">
            <Text role="heading" className="mb-1 text-lg font-extrabold">
              {t("games.result.words", { count: words.length })}
            </Text>
            {words.map((id) => (
              <View
                key={id}
                className="border-b border-border py-2 last:border-b-0"
              >
                <PlaceWord placeId={id} size={22} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View className="flex-row gap-2.5 px-4 pb-3 pt-3">
        <NightButton
          testID="mary-over-back"
          variant="outline"
          className="flex-1"
          label={t("games.result.back")}
          onPress={onBack}
        />
        {canPlayAgain && (
          <NightButton
            testID="mary-again"
            className="flex-1"
            label={t("games.result.again")}
            isBusy={again.isPending}
            icon={
              <Icon
                as={RotateCcw}
                size={18}
                className="text-primary-foreground"
              />
            }
            onPress={() => again.mutate()}
          />
        )}
      </View>
    </View>
  );
}
