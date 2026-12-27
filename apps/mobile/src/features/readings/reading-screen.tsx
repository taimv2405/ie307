import { hasJapanese, type Reading, type Sentence } from "@ie307/contracts";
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
import { findCharacter } from "@/components/word-lookup/find-character";
import {
  findToken,
  getTokenText,
} from "@/components/word-lookup/sentence-items";
import { useTodaySync } from "@/lib/today";

import {
  LoadingWord,
  LookupPanel,
  WordInSentence,
} from "./components/lookup-panel";
import { ReadingBlock } from "./components/reading-block";
import { ReadingPlayer } from "./components/reading-player";
import { findSentence, splitBlocks } from "./split-blocks";
import { useKeepInView } from "./use-keep-in-view";
import { useReading } from "./use-readings";
import { useSentenceSpeech } from "./use-sentence-speech";
import { useSentenceWords } from "./use-word-lookup";

type Selected = {
  sentence: Sentence;
  at: number;
};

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
  const [selected, setSelected] = useState<Selected | null>(null);
  const { tokens, errorReason, retry } = useSentenceWords(
    selected?.sentence.id,
  );
  const token = selected && tokens && findToken(tokens, selected.at);
  const word = token && {
    start: token.start,
    end: token.start + getTokenText(token).length,
  };
  useTodaySync();
  const { viewportProps, listProps, getBlockProps, getDrawnText, isTap } =
    useKeepInView(
      blocks,
      selected && word ? { sentence: selected.sentence, word } : null,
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

  async function handlePress(index: number, event: GestureResponderEvent) {
    if (!isTap(event)) {
      return;
    }
    const { pageX, pageY } = event.nativeEvent;
    const at = await findCharacter(getDrawnText(index), { pageX, pageY });
    const found = at === null ? null : findSentence(blocks[index], at);
    const nearby = found?.sentence.text.slice(
      Math.max(0, found.at - 1),
      found.at + 2,
    );
    if (!found || !nearby || !hasJapanese(nearby)) {
      return;
    }
    speech.stop();
    setSelected(found);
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
              highlights={word ? [word] : []}
              onPress={(event) => void handlePress(index, event)}
            />
          )}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={5}
          contentContainerClassName="w-full max-w-xl gap-4 self-center px-6 pb-10 pt-4"
        />
      </View>
      {selected ? (
        <LookupPanel>
          {token ? (
            <WordInSentence
              key={`${selected.sentence.id}-${token.start}`}
              sentence={selected.sentence}
              token={token}
              onClose={() => setSelected(null)}
            />
          ) : (
            <LoadingWord
              errorReason={errorReason}
              onRetry={retry}
              onClose={() => setSelected(null)}
            />
          )}
        </LookupPanel>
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
