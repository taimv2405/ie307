import type { KarutaReview as ReviewPair, KarutaState } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { BookmarkCheck, BookmarkPlus, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { keepKarutaPair } from "@/lib/games/karuta-api";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningCards } from "@/lib/learning";
import { useSaveWord } from "@/lib/today";
import { cn } from "@/lib/utils";

import { sayJapanese } from "./call-voice";
import { formatSeconds } from "./format-seconds";

type KarutaReviewProps = {
  roomId: string;
  state: KarutaState;
  myUserId: number;
  partnerName: string;
};

export function KarutaReview({
  roomId,
  state: { review },
  myUserId,
  partnerName,
}: KarutaReviewProps) {
  const { t, i18n } = useTranslation();
  const meaningIn = toAppLanguage(i18n.resolvedLanguage);
  const cardIds = new Set(useLearningCards().map(({ id }) => id));
  const saveWord = useSaveWord();
  const keep = useMutation({
    networkMode: "always",
    mutationFn: (pairIds: string[]) =>
      Promise.all(
        pairIds.map((pairId) => keepKarutaPair(roomId, { pairId, meaningIn })),
      ),
    onSuccess: (phrases) => phrases.forEach((phrase) => saveWord(phrase)),
    onError: () => showErrorToast(t("games.karuta.review.failed")),
  });
  if (!review) return null;

  const isKept = ({ id }: ReviewPair) =>
    cardIds.has(`karuta-${myUserId}-${id}`);
  const missed = review.filter(
    (pair) => pair.isNew && pair.takenById !== myUserId && !isKept(pair),
  );
  const getTaker = ({ takenById, wasOnMat }: ReviewPair) => {
    if (takenById === myUserId) return t("games.karuta.review.you");
    if (takenById !== null) {
      return t("games.karuta.review.them", { name: partnerName });
    }
    return t(`games.karuta.review.${wasOnMat ? "nobody" : "offMat"}`);
  };

  return (
    <View testID="karuta-review" className="gap-2">
      <Text role="heading" className="text-lg font-extrabold">
        {t("games.karuta.review.title", { count: review.length })}
      </Text>
      {missed.length > 1 && (
        <Button
          testID="karuta-keep-all"
          variant="outline"
          disabled={keep.isPending}
          onPress={() => keep.mutate(missed.map(({ id }) => id))}
        >
          {keep.isPending ? (
            <ActivityIndicator size="small" />
          ) : (
            <Icon as={BookmarkPlus} size={18} />
          )}
          <Text>
            {t("games.karuta.review.keepAll", { count: missed.length })}
          </Text>
        </Button>
      )}
      {review.map((pair) => {
        const text = pair.noun + pair.particle + pair.verb;
        const hasCard = isKept(pair);
        const time = pair.myMs ?? pair.bestMs;
        return (
          <View key={pair.id} className="flex-row items-center">
            <Pressable
              role="button"
              aria-label={t("games.listen", { word: text })}
              onPress={() =>
                sayJapanese(pair.noun + pair.particle + pair.verbReading)
              }
              className="min-w-0 flex-1 flex-row items-center gap-3 rounded-2xl px-2 py-2.5 active:bg-muted"
            >
              <Icon as={Volume2} size={18} className="text-primary" />
              <View className="min-w-0 flex-1">
                <Text className="text-[17px] font-extrabold leading-7">
                  {pair.noun}
                  <Text className="text-[17px] font-extrabold text-primary">
                    {pair.particle}
                  </Text>
                  {pair.verb}
                </Text>
                <Text className="text-[13px] font-semibold text-muted-foreground">
                  {`${pair.nounReading}${pair.particle} ${pair.verbReading}`}
                </Text>
                <Text className="text-[14px] leading-5">{pair[meaningIn]}</Text>
                <View className="mt-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                  <Text
                    className={cn(
                      "text-[13px] font-extrabold",
                      pair.takenById === myUserId
                        ? "text-success"
                        : "text-muted-foreground",
                    )}
                  >
                    {getTaker(pair)}
                  </Text>
                  {time !== null && (
                    <Text className="text-[13px] font-bold text-muted-foreground">
                      {t(
                        pair.myMs !== null
                          ? "games.karuta.review.time"
                          : "games.karuta.review.best",
                        { seconds: formatSeconds(time, meaningIn) },
                      )}
                    </Text>
                  )}
                  {pair.isRecord && (
                    <Text className="rounded-full bg-warm-container px-2 py-0.5 text-[12px] font-extrabold text-warm">
                      {t("games.karuta.review.record")}
                    </Text>
                  )}
                </View>
              </View>
            </Pressable>
            <Pressable
              role="button"
              testID={`karuta-keep-${pair.id}`}
              aria-label={t(
                hasCard
                  ? "games.karuta.review.kept"
                  : "games.karuta.review.keep",
                { pair: text },
              )}
              disabled={hasCard || keep.isPending}
              onPress={() => keep.mutate([pair.id])}
              className="h-12 w-12 items-center justify-center rounded-full active:bg-muted"
            >
              <Icon
                as={hasCard ? BookmarkCheck : BookmarkPlus}
                size={22}
                className={hasCard ? "text-success" : "text-primary"}
              />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
