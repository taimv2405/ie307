import { type Reading, splitWords } from "@ie307/contracts";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  FlatList,
  type GestureResponderEvent,
  View,
} from "react-native";

import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { useTodaySync } from "@/lib/today";

import { LookupPanel } from "./components/lookup-panel";
import { ReadingBlock, type SelectedWord } from "./components/reading-block";
import { ReadingPlayer } from "./components/reading-player";
import { splitBlocks } from "./split-blocks";
import { useKeepInView } from "./use-keep-in-view";
import { useReading } from "./use-readings";
import { useSavedWord } from "./use-saved-word";
import { useSentenceSpeech } from "./use-sentence-speech";
import { useWordLookup } from "./use-word-lookup";

export function ReadingScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, refetch } = useReading(Number(id));

  if (data) {
    return <ReadingContent reading={data} />;
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("readings.title")}</Stack.Title>
      {data === null ? (
        <EmptyState
          title={t("readings.notFound.title")}
          body={t("readings.notFound.body")}
        />
      ) : isPending ? (
        <LoadingState />
      ) : (
        <ErrorState
          title={t("readings.error.title")}
          body={t("readings.error.body")}
          retryLabel={t("readings.error.retry")}
          onRetry={() => void refetch()}
        />
      )}
    </ScreenContainer>
  );
}

function ReadingContent({ reading }: { reading: Reading }) {
  const { t } = useTranslation();
  const blocks = splitBlocks(reading.sentences);
  const speech = useSentenceSpeech(reading.sentences);
  const [selected, setSelected] = useState<SelectedWord | null>(null);
  const word =
    selected && splitWords(selected.sentence.text)[selected.wordIndex];
  const { lookup, errorReason, retry } = useWordLookup(selected);
  const saved = useSavedWord(reading, selected?.sentence, lookup);
  useTodaySync();
  const highlights = lookup?.spans ?? (word ? [word] : []);
  const { viewportProps, listProps, getBlockProps, isTap } = useKeepInView(
    blocks,
    selected && word && { sentence: selected.sentence, word },
  );

  const isOpen = selected !== null;
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setSelected(null);
        return true;
      },
    );
    return () => subscription.remove();
  }, [isOpen]);

  function handlePressWord(next: SelectedWord, event: GestureResponderEvent) {
    if (!isTap(event)) {
      return;
    }
    speech.stop();
    setSelected(next);
  }

  return (
    <ScreenContainer>
      <Stack.Title>{reading.title ?? t("readings.untitled")}</Stack.Title>
      <View {...viewportProps} className="flex-1">
        <FlatList
          {...listProps}
          data={blocks}
          keyExtractor={(sentences) => String(sentences[0].id)}
          renderItem={({ item, index }) => (
            <ReadingBlock
              {...getBlockProps(index)}
              sentences={item}
              selectedId={selected?.sentence.id}
              highlights={highlights}
              onPressWord={handlePressWord}
            />
          )}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={5}
          contentContainerClassName="w-full max-w-xl gap-4 self-center px-6 pb-10 pt-4"
        />
      </View>
      {selected && word ? (
        <LookupPanel
          word={selected.sentence.text.slice(word.start, word.end)}
          sentence={selected.sentence.text}
          highlights={highlights}
          lookup={lookup}
          errorReason={errorReason}
          saved={saved}
          onRetry={retry}
          onClose={() => setSelected(null)}
        />
      ) : (
        <ReadingPlayer
          isPlaying={speech.isPlaying}
          onPlay={speech.play}
          onStop={speech.stop}
        />
      )}
    </ScreenContainer>
  );
}
