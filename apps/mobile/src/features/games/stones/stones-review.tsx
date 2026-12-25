import type { StonesReviewWord, StonesState } from "@ie307/contracts";
import { Check, Volume2, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type StonesReviewProps = {
  state: StonesState;
  myUserId: number;
  partnerName: string;
};

export function StonesReview({
  state: { review },
  myUserId,
  partnerName,
}: StonesReviewProps) {
  const { t } = useTranslation();
  if (!review) return null;
  const { columns, finals } = review;
  const mine = finals.filter(({ playerId }) => playerId === myUserId);
  const theirs = finals.filter(({ playerId }) => playerId !== myUserId);

  return (
    <View testID="stones-review" className="gap-4">
      <WordGroup
        title={t("games.stones.review.columns")}
        words={columns}
        getNote={({ playerId }) =>
          playerId === null
            ? t("games.stones.lock.openedNobody")
            : playerId === myUserId
              ? t("games.stones.lock.openedYou")
              : t("games.stones.lock.openedThem", { name: partnerName })
        }
      />
      <WordGroup title={t("games.stones.review.mine")} words={mine} />
      <WordGroup
        title={t("games.stones.review.theirs", { name: partnerName })}
        words={theirs}
      />
    </View>
  );
}

type WordGroupProps = {
  title: string;
  words: StonesReviewWord[];
  getNote?: (word: StonesReviewWord) => string;
};

function WordGroup({ title, words, getNote }: WordGroupProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  if (words.length === 0) return null;

  return (
    <View className="gap-1">
      <Text role="heading" className="mb-1 text-lg font-extrabold">
        {title}
      </Text>
      {words.map((item) => (
        <Pressable
          key={item.word}
          role="button"
          aria-label={t("games.listen", { word: item.word })}
          onPress={() => void pronounce(item.word)}
          className="flex-row items-center gap-3 rounded-2xl px-2 py-2.5 active:bg-muted"
        >
          <View className="min-w-0 flex-1">
            <View className="flex-row flex-wrap items-baseline gap-x-2">
              <Text className="text-xl font-extrabold leading-8">
                {item.word}
              </Text>
              <Text className="text-[15px] font-bold text-primary">
                {item.readings.join("")}
              </Text>
              <Text className="text-xs font-bold uppercase text-muted-foreground">
                {item.syllables.join(" ")}
              </Text>
            </View>
            <Text className="text-[13px] leading-[19px] text-muted-foreground">
              {item[language]}
            </Text>
            {item.falseFriend && (
              <Text className="mt-0.5 text-[13px] font-semibold leading-[18px] text-warm">
                {item.falseFriend}
              </Text>
            )}
          </View>
          {getNote ? (
            <Text
              numberOfLines={1}
              className="max-w-[88px] rounded-full bg-warm-container px-2 py-0.5 text-[11px] font-extrabold text-warm"
            >
              {getNote(item)}
            </Text>
          ) : (
            <View
              role="img"
              aria-label={t(
                item.isRight
                  ? "games.stones.review.right"
                  : "games.stones.review.wrong",
              )}
              className={cn(
                "h-6 w-6 items-center justify-center rounded-full",
                item.isRight ? "bg-success-container" : "bg-muted",
              )}
            >
              <Icon
                as={item.isRight ? Check : X}
                size={14}
                strokeWidth={3.5}
                className={
                  item.isRight ? "text-success" : "text-muted-foreground"
                }
              />
            </View>
          )}
          <Icon as={Volume2} size={18} className="text-primary" />
        </Pressable>
      ))}
    </View>
  );
}
