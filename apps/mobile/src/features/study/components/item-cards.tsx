import { Check, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { AppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ExampleSentence, ExampleWords } from "./examples";
import type { GrammarItem, KanjiItem, VocabItem } from "../data";

type ItemCardProps<T> = {
  item: T;
  appLang: AppLanguage;
  learned: boolean;
  onToggleLearned: () => void;
  onSpeak: (text: string) => void;
};

function LearnedToggle({
  learned,
  onPress,
}: {
  learned: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      role="button"
      hitSlop={6}
      onPress={onPress}
      className={cn(
        "flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-75",
        learned ? "bg-success-container" : "bg-muted",
      )}
    >
      <Icon
        as={Check}
        size={13}
        className={learned ? "text-success" : "text-muted-foreground"}
      />
      <Text
        className={cn(
          "text-[11px] font-extrabold",
          learned ? "text-success" : "text-muted-foreground",
        )}
      >
        {learned ? t("study.learned") : t("study.markLearned")}
      </Text>
    </Pressable>
  );
}

export function KanjiCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: ItemCardProps<KanjiItem>) {
  const { t } = useTranslation();
  return (
    <View className="gap-3 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start gap-3.5">
        <Pressable
          role="button"
          onPress={() => onSpeak(item.examples[0]?.word ?? item.character)}
          className="h-16 w-16 items-center justify-center rounded-2xl bg-primary-container active:opacity-80"
        >
          <Text className="text-3xl font-black text-primary-container-foreground">
            {item.character}
          </Text>
        </Pressable>

        <View className="min-w-0 flex-1 gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-base font-extrabold text-primary">
              {item.hanViet}
            </Text>
            <LearnedToggle learned={learned} onPress={onToggleLearned} />
          </View>
          <Text className="text-sm font-bold text-foreground">
            {appLang === "vi" ? item.meaningVi : item.meaningEn}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {t("study.onyomi")}: {item.onyomi} · {t("study.kunyomi")}:{" "}
            {item.kunyomi}
          </Text>
        </View>
      </View>

      <View className="border-t border-border pt-2.5">
        <ExampleWords item={item} appLang={appLang} onSpeak={onSpeak} />
      </View>
    </View>
  );
}

export function VocabCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: ItemCardProps<VocabItem>) {
  return (
    <View className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-baseline gap-2">
            <Text className="text-xl font-black text-foreground">
              {item.word}
            </Text>
            <Text className="text-xs font-bold text-primary">
              {item.reading}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground">
            {appLang === "vi" ? item.partOfSpeechVi : item.partOfSpeechEn}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Pressable
            role="button"
            hitSlop={6}
            onPress={() => onSpeak(item.word)}
            className="h-8 w-8 items-center justify-center rounded-full bg-primary-container active:opacity-75"
          >
            <Icon
              as={Volume2}
              size={15}
              className="text-primary-container-foreground"
            />
          </Pressable>
          <LearnedToggle learned={learned} onPress={onToggleLearned} />
        </View>
      </View>

      <Text className="text-sm font-bold text-foreground">
        {appLang === "vi" ? item.meaningVi : item.meaningEn}
      </Text>

      <ExampleSentence item={item} appLang={appLang} onSpeak={onSpeak} />
    </View>
  );
}

export function GrammarCard({
  item,
  appLang,
  learned,
  onToggleLearned,
  onSpeak,
}: ItemCardProps<GrammarItem>) {
  return (
    <View className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-lg font-black text-primary">
            {item.pattern}
          </Text>
          <View className="self-start rounded-lg bg-primary-container/70 px-2.5 py-0.5">
            <Text className="text-xs font-bold text-primary-container-foreground">
              {item.formation}
            </Text>
          </View>
        </View>
        <LearnedToggle learned={learned} onPress={onToggleLearned} />
      </View>

      <Text className="text-sm font-extrabold text-foreground">
        {appLang === "vi" ? item.meaningVi : item.meaningEn}
      </Text>
      <Text className="text-xs leading-5 text-muted-foreground">
        {appLang === "vi" ? item.noteVi : item.noteEn}
      </Text>

      <ExampleSentence item={item} appLang={appLang} onSpeak={onSpeak} />
    </View>
  );
}
