import { LAST_REVIEW_STAGE, REVIEW_INTERVAL_DAYS } from "@ie307/contracts";
import { CircleCheck, RotateCcw, Trash2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { HighlightedText } from "@/components/highlighted-text";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getSpokenText } from "@/lib/learning/cards";
import type { LearningCard } from "@/lib/learning/types";
import { useCardSource } from "@/lib/learning/use-card-source";
import { useMarkKnown, useRelearnWord } from "@/lib/today";

import { useWhen } from "../use-when";
import { LevelBars } from "./level-bars";

type WordSheetProps = {
  card: LearningCard;
  onPlay: (text: string) => void;
  onRemove: () => void;
  onClose: () => void;
};

export function WordSheet({ card, onPlay, onRemove, onClose }: WordSheetProps) {
  const { t } = useTranslation();
  const getSource = useCardSource();
  const getWhen = useWhen();
  const markKnown = useMarkKnown();
  const relearn = useRelearnWord();
  const { headword, pronunciation, translation, status, stage, context } = card;

  return (
    <BottomSheet
      title={headword}
      closeLabel={t("cards.detail.close")}
      onClose={onClose}
    >
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          {pronunciation && (
            <Text className="text-lg text-muted-foreground">
              {pronunciation}
            </Text>
          )}
          <Text className="text-xl font-extrabold text-primary">
            {translation}
          </Text>
        </View>
        <ListenButton
          label={t("cards.detail.listen", { word: headword })}
          testID="word-listen"
          onPress={() => onPlay(getSpokenText(card))}
        />
      </View>

      <View
        accessible
        className="flex-row items-center gap-4 rounded-2xl border-2 border-outline px-4 py-3"
      >
        <LevelBars stage={stage} large />
        <View className="flex-1">
          <Text className="font-extrabold">
            {t(`cards.level.${status}`, { level: stage })}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {stage === 0
              ? t("cards.detail.waiting")
              : t("cards.detail.next", { when: getWhen(card.dueOn) })}
          </Text>
        </View>
      </View>

      <Pressable
        role="button"
        accessibilityHint={t("cards.detail.listenExample")}
        testID="word-example"
        onPress={() => onPlay(context.text)}
        className="gap-1 rounded-2xl bg-muted p-4 active:opacity-75"
      >
        <HighlightedText
          text={context.text}
          spans={context.spans}
          className="text-lg font-semibold leading-7"
        />
        {context.translation && (
          <Text className="text-muted-foreground">{context.translation}</Text>
        )}
        <Text className="mt-1 text-sm font-bold text-muted-foreground">
          {getSource(context)}
        </Text>
      </Pressable>

      <View className="gap-1">
        {status === "known" ? (
          <Button
            variant="outline"
            testID="word-relearn"
            onPress={() => relearn(card.id)}
          >
            <Icon as={RotateCcw} size={18} />
            <Text>{t("cards.detail.relearn")}</Text>
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              testID="word-known"
              onPress={() => markKnown(card.id)}
            >
              <Icon as={CircleCheck} size={18} />
              <Text>{t("cards.detail.known")}</Text>
            </Button>
            <Text className="text-center text-sm text-muted-foreground">
              {t("cards.detail.knownHint", {
                count: REVIEW_INTERVAL_DAYS[LAST_REVIEW_STAGE - 1],
              })}
            </Text>
          </>
        )}
        <Button variant="ghost" testID="word-remove" onPress={onRemove}>
          <Icon as={Trash2} size={18} className="text-destructive" />
          <Text className="text-destructive">{t("cards.detail.remove")}</Text>
        </Button>
      </View>
    </BottomSheet>
  );
}
