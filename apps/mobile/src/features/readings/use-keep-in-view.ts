import type { Sentence, TextSpan } from "@ie307/contracts";
import { type ComponentRef, useEffect, useEffectEvent, useRef } from "react";
import type {
  FlatListInstance,
  GestureResponderEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  TextLayoutEvent,
  View,
} from "react-native";

import type { DrawnText } from "@/components/word-lookup/find-character";

type TextLayoutLine = TextLayoutEvent["nativeEvent"]["lines"][number];

const MARGIN = 12;
const TAP_SLOP = 12;

function getLineRange(lines: TextLayoutLine[], { start, end }: TextSpan) {
  let offset = 0;
  const covered = lines.filter(({ text }) => {
    const lineStart = offset;
    offset += text.length;
    return lineStart < end && offset > start;
  });
  const first = covered.at(0);
  const last = covered.at(-1);
  return first && last ? { top: first.y, bottom: last.y + last.height } : null;
}

export function useKeepInView(
  blocks: Sentence[][],
  selected: { sentence: Sentence; word: TextSpan } | null,
) {
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const listRef = useRef<FlatListInstance>(null);
  const nodesRef = useRef(new Map<number, ComponentRef<typeof View>>());
  const linesRef = useRef(new Map<number, TextLayoutLine[]>());
  const scrollYRef = useRef(0);
  const touchRef = useRef({ pageY: 0, scrollY: 0 });

  function reveal() {
    if (!selected) {
      return;
    }
    const { sentence, word } = selected;
    const blockIndex = blocks.findIndex((block) => block.includes(sentence));
    const block = blocks[blockIndex] ?? [];
    const node = nodesRef.current.get(blockIndex);
    const lines = linesRef.current.get(blockIndex) ?? [];
    const offset = block
      .slice(0, block.indexOf(sentence))
      .reduce((length, { text }) => length + text.length + 1, 0);
    const sentenceRange = getLineRange(lines, {
      start: offset,
      end: offset + sentence.text.length,
    });
    const wordRange = getLineRange(lines, {
      start: offset + word.start,
      end: offset + word.end,
    });
    if (!node || !sentenceRange || !wordRange) {
      return;
    }
    viewportRef.current?.measureInWindow((_x, top, _width, height) => {
      node.measureInWindow((_blockX, blockTop) => {
        const hidden = Math.min(
          blockTop + sentenceRange.bottom + MARGIN - (top + height),
          blockTop + wordRange.top - MARGIN - top,
        );
        if (hidden > 0) {
          listRef.current?.scrollToOffset({
            offset: scrollYRef.current + hidden,
            animated: true,
          });
        }
      });
    });
  }

  const revealSelected = useEffectEvent(reveal);
  const sentenceId = selected?.sentence.id;
  const wordStart = selected?.word.start;
  useEffect(() => {
    revealSelected();
  }, [sentenceId, wordStart]);

  return {
    viewportProps: {
      ref: viewportRef,
      onLayout: reveal,
      onTouchStart: ({ nativeEvent: { pageY } }: GestureResponderEvent) => {
        touchRef.current = { pageY, scrollY: scrollYRef.current };
      },
    },
    isTap: ({ nativeEvent: { pageY } }: GestureResponderEvent) =>
      Math.abs(pageY - touchRef.current.pageY) < TAP_SLOP &&
      Math.abs(scrollYRef.current - touchRef.current.scrollY) < TAP_SLOP,
    listProps: {
      ref: listRef,
      scrollEventThrottle: 16,
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollYRef.current = event.nativeEvent.contentOffset.y;
      },
    },
    getDrawnText: (index: number): DrawnText => ({
      element: nodesRef.current.get(index) ?? null,
      lines: linesRef.current.get(index) ?? [],
    }),
    getBlockProps: (index: number) => ({
      ref: (node: ComponentRef<typeof View> | null) => {
        if (node) {
          nodesRef.current.set(index, node);
        } else {
          nodesRef.current.delete(index);
        }
      },
      onTextLayout: (event: TextLayoutEvent) => {
        linesRef.current.set(index, event.nativeEvent.lines);
      },
    }),
  };
}
