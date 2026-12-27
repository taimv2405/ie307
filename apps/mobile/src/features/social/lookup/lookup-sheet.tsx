import type { DictionaryWord, TextToken } from "@ie307/contracts";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import { BookMarked, ChevronRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { ListenButton } from "@/components/listen-button";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { DictionaryCredit } from "@/components/word-lookup/dictionary-credit";
import { Homographs } from "@/components/word-lookup/homographs";
import {
  findToken,
  getTokenText,
} from "@/components/word-lookup/sentence-items";
import { useWordCard } from "@/components/word-lookup/use-word-card";
import { WordDetails } from "@/components/word-lookup/word-details";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useReadText } from "@/lib/dictionary/use-read-text";
import { toAppLanguage } from "@/lib/i18n";
import { useLearningCards } from "@/lib/learning";

import { createWordPhrase } from "./lookup-api";
import { TappableSentence } from "./tappable-sentence";

type LookupSheetProps = {
  text: string;
  /** The character that was tapped. */
  at: number;
  onClose: () => void;
};

/** What the words of a message mean, and how they are read. */
export function LookupSheet({ text, at, onClose }: LookupSheetProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const { tokens, errorReason, retry } = useReadText(text);
  const [picked, setPicked] = useState(at);
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => () => void Speech.stop(), []);

  const token = tokens && findToken(tokens, picked);
  const word = token?.words[wordIndex];

  function select(start: number) {
    setPicked(start);
    setWordIndex(0);
  }

  return (
    <BottomSheet
      title={t("social.lookup.title")}
      closeLabel={t("readings.lookup.close")}
      onClose={onClose}
    >
      <View className="flex-row items-end gap-3 rounded-2xl bg-muted p-4">
        <View className="min-w-0 flex-1">
          {tokens ? (
            <TappableSentence
              tokens={tokens}
              selectedStart={token?.start}
              onSelect={select}
            />
          ) : (
            <Text className="text-xl font-bold leading-7">{text}</Text>
          )}
        </View>
        <ListenButton
          testID="lookup-play-sentence"
          label={t("readings.lookup.playSentence")}
          onPress={() => void pronounce(text)}
        />
      </View>

      {errorReason ? (
        <View className="gap-3">
          <Text className="text-destructive">
            {t(`readings.lookup.errors.${errorReason}`)}
          </Text>
          <Button testID="lookup-retry" onPress={retry}>
            <Text>{t("readings.lookup.retry")}</Text>
          </Button>
        </View>
      ) : token && word ? (
        <>
          <WordDetails word={word} surface={getTokenText(token)} />
          <Homographs
            words={token.words}
            selected={wordIndex}
            onSelect={setWordIndex}
          />
          <WordCardBar
            key={word.phraseId}
            word={word}
            token={token}
            text={text}
          />
        </>
      ) : tokens ? (
        <View className="gap-1 py-2">
          <Text className="text-xl font-extrabold">
            {t("social.lookup.unknown")}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {t("social.lookup.unknownBody")}
          </Text>
        </View>
      ) : (
        <View className="flex-row items-center gap-2 py-6">
          <ActivityIndicator size="small" />
          <Text className="text-muted-foreground">
            {t("readings.lookup.pending")}
          </Text>
        </View>
      )}

      <NotebookLink onClose={onClose} />
      <DictionaryCredit />
    </BottomSheet>
  );
}

type WordCardBarProps = {
  word: DictionaryWord;
  token: TextToken;
  text: string;
};

function WordCardBar({ word, token, text }: WordCardBarProps) {
  const { t, i18n } = useTranslation();
  const end = token.start + getTokenText(token).length;
  const card = useWordCard(word, () =>
    createWordPhrase({
      phraseId: word.phraseId,
      headword: word.headword,
      meaningIn: toAppLanguage(i18n.resolvedLanguage),
      text,
      span: { start: token.start, end },
    }),
  );

  return (
    <SaveBar
      saveLabel={t("social.lookup.save")}
      isReady={!card.isSaving}
      isSaved={card.isSaved}
      canUnsave={card.canUnsave}
      onSave={card.save}
      onUnsave={card.unsave}
    />
  );
}

function NotebookLink({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const count = useLearningCards().length;
  if (count === 0) return null;

  return (
    <Pressable
      role="link"
      testID="lookup-notebook"
      onPress={() => {
        onClose();
        router.push("/cards");
      }}
      className="min-h-12 flex-row items-center gap-3 rounded-2xl border-2 border-outline px-4 active:bg-muted"
    >
      <Icon as={BookMarked} size={18} className="text-primary" />
      <Text className="flex-1 font-bold">
        {t("social.lookup.notebook", { count })}
      </Text>
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}
