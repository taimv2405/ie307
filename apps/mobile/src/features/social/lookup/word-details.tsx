import type { DictionaryWord } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { ListenButton } from "@/components/listen-button";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SHORT_LIST = 3;

type WordDetailsProps = {
  word: DictionaryWord;
  /** The word as the message has it. */
  surface: string;
};

export function WordDetails({ word, surface }: WordDetailsProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const { headword, reading, level, kinds, forms } = word;

  return (
    <View aria-live="polite" className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-3xl font-black leading-10">{headword}</Text>
          {reading && (
            <Text className="text-base font-bold text-muted-foreground">
              {reading}
            </Text>
          )}
        </View>
        <ListenButton
          testID="lookup-play-word"
          label={`${t("readings.lookup.playWord")}: ${headword}`}
          // Some kanji are read in several ways, kana in only one.
          onPress={() => void pronounce(reading ?? headword)}
        />
      </View>

      <Meanings key={word.phraseId} word={word} />

      <View className="flex-row flex-wrap gap-1.5">
        {level && <Tag label={level} strong />}
        {kinds.map((kind) => (
          <Tag key={kind} label={t(`social.lookup.kinds.${kind}`)} />
        ))}
      </View>

      {forms.length > 0 && (
        <Text className="text-sm text-muted-foreground">
          <Text className="text-sm font-extrabold">{surface}</Text>
          {" = "}
          {[
            headword,
            ...forms.map((form) => t(`social.lookup.forms.${form}`)),
          ].join(" + ")}
        </Text>
      )}
    </View>
  );
}

function Tag({ label, strong = false }: { label: string; strong?: boolean }) {
  return (
    <View
      className={cn(
        "rounded-full px-2.5 py-1",
        strong ? "bg-primary-container" : "bg-muted",
      )}
    >
      <Text
        className={cn(
          "text-xs font-extrabold",
          strong
            ? "text-primary-container-foreground"
            : "text-muted-foreground",
        )}
      >
        {label}
      </Text>
    </View>
  );
}

function Meanings({ word: { vietnamese, english } }: { word: DictionaryWord }) {
  const { t, i18n } = useTranslation();
  const [showsAll, setShowsAll] = useState(false);
  const isVietnamese = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const main = isVietnamese && vietnamese ? vietnamese : english[0];
  const others = main === vietnamese ? english : english.slice(1);
  const shown = showsAll ? others : others.slice(0, SHORT_LIST);

  return (
    <View className="gap-1">
      <Text className="text-xl font-extrabold leading-7 text-primary">
        {main}
      </Text>
      {shown.map((meaning) => (
        <Text key={meaning} className="text-sm leading-5 text-muted-foreground">
          {meaning}
        </Text>
      ))}
      {others.length > shown.length && (
        <Pressable
          role="button"
          testID="lookup-more"
          hitSlop={8}
          onPress={() => setShowsAll(true)}
          className="self-start active:opacity-70"
        >
          <Text className="text-sm font-extrabold text-primary">
            {t("social.lookup.more", { count: others.length - shown.length })}
          </Text>
        </Pressable>
      )}
      {isVietnamese && !vietnamese && (
        <Text className="text-xs font-semibold text-muted-foreground">
          {t("social.lookup.englishOnly")}
        </Text>
      )}
    </View>
  );
}
