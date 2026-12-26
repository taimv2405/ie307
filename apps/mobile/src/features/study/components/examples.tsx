import { Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { AppLanguage } from "@/lib/i18n";

import type { GrammarItem, KanjiItem, VocabItem } from "../data";

type ExampleProps<T> = {
  item: T;
  appLang: AppLanguage;
  onSpeak: (text: string) => void;
};

/** The words that use a kanji; press one to hear it. */
export function ExampleWords({
  item,
  appLang,
  onSpeak,
}: ExampleProps<KanjiItem>) {
  const { t } = useTranslation();
  return (
    <View className="gap-1.5">
      {item.examples.map((example) => (
        <Pressable
          key={example.word}
          role="button"
          accessibilityHint={t("study.play")}
          onPress={() => onSpeak(example.word)}
          className="min-h-11 flex-row items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 active:opacity-80"
        >
          <View className="shrink flex-row flex-wrap items-center gap-x-2">
            <Text className="text-sm font-extrabold">{example.word}</Text>
            <Text className="text-xs text-muted-foreground">
              ({example.reading})
            </Text>
          </View>
          <View className="shrink flex-row items-center gap-2">
            <Text className="shrink text-xs font-semibold">
              {appLang === "vi" ? example.meaningVi : example.meaningEn}
            </Text>
            <Icon as={Volume2} size={14} className="text-primary" />
          </View>
        </Pressable>
      ))}
    </View>
  );
}

/** A sentence with its translation; press it to hear it. */
export function ExampleSentence({
  item,
  appLang,
  onSpeak,
}: ExampleProps<VocabItem | GrammarItem>) {
  const { t } = useTranslation();
  return (
    <Pressable
      role="button"
      accessibilityHint={t("study.play")}
      onPress={() => onSpeak(item.exampleJp)}
      className="gap-1 rounded-2xl bg-muted/60 p-3 active:opacity-80"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-sm font-bold">{item.exampleJp}</Text>
        <Icon as={Volume2} size={14} className="text-primary" />
      </View>
      <Text className="text-xs text-muted-foreground">
        {appLang === "vi" ? item.exampleVi : item.exampleEn}
      </Text>
    </Pressable>
  );
}
