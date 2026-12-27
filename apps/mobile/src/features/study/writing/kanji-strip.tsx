import { Check } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import type { KanjiItem } from "../data";

/** The width of one kanji with the room up to the next. */
const STEP = 52;
/** How many are seen before the current one. */
const BEFORE = 2.5;

type KanjiStripProps = {
  deck: readonly KanjiItem[];
  currentId: string;
  /** The current one is to be written from memory. */
  isHidden: boolean;
  written: ReadonlySet<string>;
  onPick: (id: string) => void;
};

/** All kanji of the deck in one line. */
export function KanjiStrip({
  deck,
  currentId,
  isHidden,
  written,
  onPick,
}: KanjiStripProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const place = deck.findIndex(({ id }) => id === currentId);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      x: Math.max(0, (place - BEFORE) * STEP),
      animated: true,
    });
  }, [place]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      className="grow-0"
      contentContainerClassName="px-3 pt-1"
    >
      {deck.map(({ id, character, hanViet }) => {
        const isCurrent = id === currentId;
        const isWritten = written.has(id);
        const isSecret = isCurrent && isHidden;
        const name = isSecret ? hanViet : character;
        return (
          <View key={id} className="p-1">
            <Pressable
              role="button"
              testID={`writing-kanji-${id}`}
              aria-label={
                isWritten ? `${name}, ${t("study.writing.known")}` : name
              }
              aria-selected={isCurrent}
              onPress={() => onPick(id)}
              className={cn(
                "h-11 w-11 items-center justify-center rounded-xl border-2 active:opacity-75",
                isCurrent
                  ? "border-primary bg-primary-container"
                  : "border-outline bg-card",
              )}
            >
              <Text
                allowFontScaling={false}
                className={cn(
                  "text-xl font-black leading-[28px]",
                  isCurrent && "text-primary-container-foreground",
                )}
              >
                {isSecret ? "?" : character}
              </Text>
            </Pressable>
            {isWritten && (
              <View className="pointer-events-none absolute right-0 top-0 h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-background bg-success">
                <Icon
                  as={Check}
                  size={9}
                  strokeWidth={5}
                  className="text-card"
                />
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
