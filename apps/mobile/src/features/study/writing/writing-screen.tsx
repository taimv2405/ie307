import { jlptLevelSchema } from "@ie307/contracts";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowRight,
  type LucideIcon,
  PenLine,
  Play,
  RotateCcw,
  Square,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Pressable,
  useWindowDimensions,
  Vibration,
  View,
} from "react-native";

import { Confetti } from "@/components/confetti";
import { ListenButton } from "@/components/listen-button";
import { ScreenContainer } from "@/components/screen-container";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import type { Point } from "@/lib/kanji/strokes";
import { cn } from "@/lib/utils";

import { DeckButton } from "../components/deck-button";
import { STUDY_BY_LEVEL } from "../data";
import { getItemMeaning } from "../item-text";
import { WRITING_MODES } from "./attempt";
import { KanjiStrip } from "./kanji-strip";
import { useWriting } from "./use-writing";
import { WritingPad } from "./writing-pad";

const MAX_PAD = 440;
/** The square needs the room more than the line of kanji does. */
const MIN_HEIGHT_FOR_STRIP = 700;

function close() {
  if (router.canGoBack()) router.back();
  else router.replace("/study");
}

/** Writes the kanji of one level with a finger, stroke by stroke. */
export function WritingScreen() {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const pronounce = usePronunciation();
  const { height } = useWindowDimensions();
  const params = useLocalSearchParams<{ level?: string; id?: string }>();
  const level = jlptLevelSchema.safeParse(params.level).data ?? "N5";
  const deck = STUDY_BY_LEVEL[level].kanji;

  const writing = useWriting(deck, params.id);
  const { item, mode, attempt, strokes, isFinished, isPlaying } = writing;
  const [room, setRoom] = useState(0);
  /** With some help it does not count yet. */
  const wantsAgain = mode === "recall" && attempt.wasHelped;

  function write(points: readonly Point[]) {
    const verdict = writing.write(points);
    // An iPhone can only shake for long.
    if (verdict === "right" && Platform.OS === "android") {
      Vibration.vibrate(12);
    }
    return verdict;
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="w-full max-w-xl flex-1 self-center">
        <View className="flex-row items-center gap-3 px-4 pb-1 pt-3">
          <Pressable
            role="button"
            testID="writing-close"
            aria-label={t("study.writing.close")}
            hitSlop={8}
            onPress={close}
            className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
          >
            <Icon as={X} size={18} />
          </Pressable>
          <Text
            role="heading"
            numberOfLines={1}
            className="min-w-0 flex-1 text-lg font-extrabold"
          >
            {t("study.writing.title", { level })}
          </Text>
          <Text
            testID="writing-count"
            className="text-sm font-extrabold text-muted-foreground"
          >
            {t("study.writing.count", {
              done: writing.writtenCount,
              total: deck.length,
            })}
          </Text>
        </View>

        {height >= MIN_HEIGHT_FOR_STRIP && (
          <KanjiStrip
            deck={deck}
            currentId={item.id}
            isHidden={mode === "recall" && !isFinished}
            written={writing.written}
            onPick={(id) => writing.open(id)}
          />
        )}

        <View className="flex-row items-center gap-3 px-4 py-2">
          <View className="min-w-0 flex-1">
            <Text numberOfLines={2} className="text-lg font-black leading-6">
              <Text className="text-lg font-black leading-6 text-primary">
                {item.hanViet}
              </Text>{" "}
              · {getItemMeaning(item, language)}
            </Text>
            <Text
              numberOfLines={1}
              className="text-sm font-bold text-muted-foreground"
            >
              {t("study.onyomi")} {item.onyomi} · {t("study.kunyomi")}{" "}
              {item.kunyomi}
            </Text>
          </View>
          <ListenButton
            testID="writing-listen"
            label={t("study.play")}
            onPress={() =>
              void pronounce(item.examples[0]?.word ?? item.character)
            }
          />
        </View>

        <View className="px-4">
          <SegmentedControl
            label={t("study.writing.modeLabel")}
            value={mode}
            options={WRITING_MODES.map((value) => {
              const label = t(`study.writing.modes.${value}`);
              return { value, label, name: label };
            })}
            onValueChange={writing.setMode}
            style={{ height: 44 }}
          />
        </View>

        <View
          testID="writing-room"
          className="flex-1 items-center justify-center px-4 py-2"
          onLayout={({ nativeEvent: { layout } }) =>
            setRoom(
              Math.floor(
                Math.min(layout.width - 32, layout.height - 16, MAX_PAD),
              ),
            )
          }
        >
          {room > 0 && (
            <WritingPad
              key={writing.round}
              size={room}
              strokes={strokes}
              done={attempt.done}
              isTraced={mode === "trace"}
              isGuided={writing.isGuided}
              played={writing.played}
              onStroke={write}
            />
          )}
          {writing.hasCompletedDeck && <Confetti />}
        </View>

        <Message
          writing={writing}
          complete={
            writing.hasCompletedDeck
              ? t("study.writing.finished.complete", {
                  count: deck.length,
                  level,
                })
              : null
          }
        />

        <View className="min-h-20 flex-row items-center gap-3 border-t border-border bg-background px-4 py-2">
          {isFinished && !isPlaying ? (
            <>
              <FinishedButton
                icon={RotateCcw}
                label={t("study.writing.clear")}
                testID="writing-again"
                isMain={wantsAgain}
                onPress={writing.restart}
              />
              <FinishedButton
                icon={mode === "trace" ? PenLine : ArrowRight}
                label={
                  mode === "trace"
                    ? t("study.writing.toRecall")
                    : t("study.writing.next")
                }
                testID="writing-next"
                isMain={!wantsAgain}
                onPress={writing.goOn}
              />
            </>
          ) : (
            <>
              <DeckButton
                icon={isPlaying ? Square : Play}
                label={
                  isPlaying ? t("study.writing.stop") : t("study.writing.watch")
                }
                testID="writing-watch"
                onPress={writing.togglePlaying}
              />
              <DeckButton
                icon={RotateCcw}
                label={t("study.writing.clear")}
                testID="writing-clear"
                onPress={writing.restart}
              />
            </>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}

type FinishedButtonProps = {
  icon: LucideIcon;
  label: string;
  testID: string;
  /** The one that helps most now. The other one is only its icon. */
  isMain: boolean;
  onPress: () => void;
};

function FinishedButton({
  icon,
  label,
  testID,
  isMain,
  onPress,
}: FinishedButtonProps) {
  return (
    <Button
      size="lg"
      variant={isMain ? "default" : "secondary"}
      testID={testID}
      aria-label={label}
      className={isMain ? "flex-1 px-3" : "px-5 shadow-none"}
      onPress={onPress}
    >
      {isMain && <Text className="font-extrabold">{label}</Text>}
      <Icon as={icon} size={20} strokeWidth={2.5} />
    </Button>
  );
}

type MessageProps = {
  writing: ReturnType<typeof useWriting>;
  /** Said once every kanji of the level is written. */
  complete: string | null;
};

/** Where one is, and what was wrong with the last stroke. */
function Message({ writing, complete }: MessageProps) {
  const { t } = useTranslation();
  const { mode, attempt, strokes, isFinished, isPlaying, isGuided } = writing;
  const { done, misses, mistake, wasHelped } = attempt;
  const total = strokes.length;
  const next = done + 1;
  const isWritten = isFinished && !isPlaying;

  function getText() {
    if (isPlaying) return t("study.writing.watching");
    if (isFinished) {
      if (mode === "trace") return t("study.writing.finished.traced");
      if (wasHelped) return t("study.writing.finished.helped");
      if (complete) return complete;
      return misses === 0
        ? t("study.writing.finished.perfect")
        : t("study.writing.finished.known", { count: misses });
    }
    if (mistake) {
      const what = t(`study.writing.mistakes.${mistake}`, { next });
      return mode === "recall" && isGuided
        ? `${what} ${t("study.writing.hint")}`
        : what;
    }
    return done === 0 ? t(`study.writing.start.${mode}`) : "";
  }

  return (
    <View className="min-h-12 flex-row items-center gap-3 px-4 pb-2">
      <View
        className={cn(
          "rounded-full px-3 py-1",
          isWritten ? "bg-success-container" : "bg-primary-container",
        )}
      >
        <Text
          testID="writing-place"
          className={cn(
            "text-sm font-extrabold",
            isWritten ? "text-success" : "text-primary-container-foreground",
          )}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {isPlaying
            ? t("study.writing.strokes", { count: total })
            : t("study.writing.stroke", { at: Math.min(next, total), total })}
        </Text>
      </View>
      <Text
        testID="writing-message"
        aria-live="polite"
        numberOfLines={2}
        className={cn(
          "min-w-0 flex-1 text-sm font-bold leading-5",
          isWritten
            ? "text-success"
            : mistake && !isPlaying
              ? "text-destructive"
              : "text-muted-foreground",
        )}
      >
        {getText()}
      </Text>
    </View>
  );
}
