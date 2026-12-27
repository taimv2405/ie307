import type { Sentence, TextToken } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { X } from "lucide-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { HighlightedText } from "@/components/highlighted-text";
import { ListenButton } from "@/components/listen-button";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { DictionaryCredit } from "@/components/word-lookup/dictionary-credit";
import { Homographs } from "@/components/word-lookup/homographs";
import { getTokenText } from "@/components/word-lookup/sentence-items";
import { useWordCard } from "@/components/word-lookup/use-word-card";
import { WordDetails } from "@/components/word-lookup/word-details";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

import { postPhrase } from "../lookup-api";
import { type LookupErrorReason, useWordLookup } from "../use-word-lookup";

export function LookupPanel({ children }: { children: ReactNode }) {
  useEffect(() => () => void Speech.stop(), []);

  return (
    <View
      testID="lookup-panel"
      className="max-h-[60%] w-full max-w-xl self-center rounded-t-3xl border-2 border-b-0 border-outline bg-card"
    >
      {children}
    </View>
  );
}

type HeaderProps = { children: ReactNode; onClose: () => void };

function Header({ children, onClose }: HeaderProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-start gap-3">
      <View className="min-h-12 flex-1 justify-center">{children}</View>
      <Pressable
        role="button"
        aria-label={t("readings.lookup.close")}
        testID="lookup-close"
        className="h-12 w-12 items-center justify-center rounded-full active:bg-muted"
        onPress={onClose}
      >
        <Icon as={X} size={24} className="text-muted-foreground" />
      </Pressable>
    </View>
  );
}

type LoadingWordProps = {
  errorReason: LookupErrorReason | null;
  onRetry: () => void;
  onClose: () => void;
};

export function LoadingWord({
  errorReason,
  onRetry,
  onClose,
}: LoadingWordProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-4 p-5">
      <Header onClose={onClose}>
        {errorReason ? (
          <Text className="text-destructive">
            {t(`readings.lookup.errors.${errorReason}`)}
          </Text>
        ) : (
          <Pending label={t("readings.lookup.pending")} />
        )}
      </Header>
      {errorReason && (
        <Button testID="lookup-retry" onPress={onRetry}>
          <Text>{t("readings.lookup.retry")}</Text>
        </Button>
      )}
    </View>
  );
}

type WordInSentenceProps = {
  sentence: Sentence;
  token: TextToken;
  onClose: () => void;
};

export function WordInSentence({
  sentence,
  token,
  onClose,
}: WordInSentenceProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const [picked, setPicked] = useState<number | null>(null);
  const { lookup, isPending, errorReason, retry } = useWordLookup(
    sentence.id,
    token.start,
  );

  const { words, start } = token;
  const surface = getTokenText(token);
  const fitting = words.findIndex(
    ({ phraseId }) => phraseId === lookup?.phraseId,
  );
  const wordIndex = picked ?? Math.max(fitting, 0);
  const word = words.at(wordIndex);

  return (
    <>
      <ScrollView
        className="shrink grow-0"
        contentContainerClassName="gap-4 p-5"
      >
        <Header onClose={onClose}>
          {word ? (
            <WordDetails
              word={word}
              surface={surface}
              meaning={wordIndex === fitting ? lookup?.meaning : undefined}
              showsOtherMeanings={false}
            />
          ) : (
            <UnknownWord surface={surface} meaning={lookup?.meaning} />
          )}
        </Header>
        <Homographs words={words} selected={wordIndex} onSelect={setPicked} />
        <View className="flex-row items-start gap-3 rounded-2xl bg-muted p-4">
          <View className="flex-1 gap-1">
            <HighlightedText
              text={sentence.text}
              spans={[{ start, end: start + surface.length }]}
              className="font-semibold"
            />
            {lookup ? (
              <Text className="text-sm text-muted-foreground">
                {lookup.translation}
              </Text>
            ) : isPending ? (
              <Pending label={t("readings.lookup.translating")} />
            ) : (
              errorReason && (
                <>
                  <Text className="text-sm text-destructive">
                    {t(`readings.lookup.errors.${errorReason}`)}
                  </Text>
                  <Pressable
                    role="button"
                    testID="lookup-retry"
                    hitSlop={12}
                    onPress={retry}
                    className="self-start active:opacity-70"
                  >
                    <Text className="text-sm font-extrabold text-primary">
                      {t("readings.lookup.retry")}
                    </Text>
                  </Pressable>
                </>
              )
            )}
          </View>
          <ListenButton
            label={t("readings.lookup.playSentence")}
            testID="lookup-play-sentence"
            onPress={() => void pronounce(sentence.text)}
          />
        </View>
        <DictionaryCredit />
      </ScrollView>
      {word && (
        <WordCardBar
          key={word.phraseId}
          word={word}
          isReady={!isPending}
          create={() =>
            postPhrase(sentence.id, {
              start,
              phraseId: word.phraseId,
              meaningIn: toAppLanguage(i18n.resolvedLanguage),
            })
          }
        />
      )}
    </>
  );
}

function Pending({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <ActivityIndicator size="small" />
      <Text className="text-sm text-muted-foreground">{label}</Text>
    </View>
  );
}

type UnknownWordProps = { surface: string; meaning: string | undefined };

function UnknownWord({ surface, meaning }: UnknownWordProps) {
  const { t } = useTranslation();
  return (
    <View aria-live="polite" className="gap-1">
      <Text className="text-3xl font-black leading-10">{surface}</Text>
      {meaning && (
        <Text className="text-xl font-extrabold leading-7 text-primary">
          {meaning}
        </Text>
      )}
      <Text className="text-sm text-muted-foreground">
        {t("social.lookup.unknown")}
      </Text>
    </View>
  );
}

type WordCardBarProps = {
  word: Parameters<typeof useWordCard>[0];
  isReady: boolean;
  create: Parameters<typeof useWordCard>[1];
};

function WordCardBar({ word, isReady, create }: WordCardBarProps) {
  const card = useWordCard(word, create);
  return (
    <View className="px-5 pb-4">
      <SaveBar
        isReady={isReady && !card.isSaving}
        isSaved={card.isSaved}
        canUnsave={card.canUnsave}
        onSave={card.save}
        onUnsave={card.unsave}
      />
    </View>
  );
}
