import { type Sentence, splitWords, type TextSpan } from "@ie307/contracts";
import type { ComponentProps } from "react";
import { type GestureResponderEvent, Text as RNText, View } from "react-native";

import { Text } from "@/components/ui/text";

export type SelectedWord = { sentence: Sentence; wordIndex: number };

type ReadingBlockProps = Pick<ComponentProps<typeof View>, "ref"> &
  Pick<ComponentProps<typeof RNText>, "onTextLayout"> & {
    sentences: Sentence[];
    selectedId: number | undefined;
    highlights: TextSpan[];
    onPressWord: (word: SelectedWord, event: GestureResponderEvent) => void;
  };

const NO_HIGHLIGHTS: TextSpan[] = [];

export function ReadingBlock({
  sentences,
  selectedId,
  highlights,
  onPressWord,
  ref,
  onTextLayout,
}: ReadingBlockProps) {
  return (
    <View ref={ref} collapsable={false}>
      <Text className="text-lg leading-9" onTextLayout={onTextLayout}>
        {sentences.map((sentence, index) => [
          index > 0 && " ",
          <ReadingSentence
            key={sentence.id}
            sentence={sentence}
            highlights={sentence.id === selectedId ? highlights : NO_HIGHLIGHTS}
            onPressWord={onPressWord}
          />,
        ])}
      </Text>
    </View>
  );
}

type ReadingSentenceProps = {
  sentence: Sentence;
  highlights: TextSpan[];
  onPressWord: (word: SelectedWord, event: GestureResponderEvent) => void;
};

function ReadingSentence({
  sentence,
  highlights,
  onPressWord,
}: ReadingSentenceProps) {
  const { text } = sentence;
  const words = splitWords(text);

  function isHighlighted(start: number, end: number) {
    return highlights.some((span) => start >= span.start && end <= span.end);
  }

  return (
    <>
      {text.slice(0, words.at(0)?.start)}
      {words.map(({ start, end }, wordIndex) => {
        const word = text.slice(start, end);
        const nextStart = words[wordIndex + 1]?.start ?? text.length;
        const gap = text.slice(end, nextStart);
        const space = gap.trim() ? "" : gap;
        const isGapHighlighted = isHighlighted(end, nextStart);
        const isPhraseEnd = isHighlighted(start, end) && !isGapHighlighted;
        return [
          <RNText
            key={start}
            suppressHighlighting
            className={isGapHighlighted ? "bg-word-unknown" : undefined}
            onPress={(event) => onPressWord({ sentence, wordIndex }, event)}
          >
            {isPhraseEnd ? (
              <>
                <RNText className="bg-word-unknown">{word}</RNText>
                {space}
              </>
            ) : (
              word + space
            )}
          </RNText>,
          space ? null : gap,
        ];
      })}
    </>
  );
}
