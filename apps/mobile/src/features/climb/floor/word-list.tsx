import { CLIMB_STATIONS, CLIMB_WORDS, type ClimbWord } from "@ie307/contracts";
import { router } from "expo-router";
import { Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

type WordListProps = {
  floor: "clouds" | "reef";
  /** The last station the learner has reached. */
  station: number;
};

export function WordList({ floor, station }: WordListProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      <View>
        <Text role="heading" className="text-lg font-extrabold">
          {t("climb.words.title")}
        </Text>
        <Text className="text-sm font-semibold text-muted-foreground">
          {t("climb.words.found", { found: station, all: CLIMB_STATIONS })}
        </Text>
      </View>
      <View className="overflow-hidden rounded-3xl border-2 border-outline">
        {CLIMB_WORDS[floor]?.map((word, index) => (
          <View
            key={word.text}
            className={index > 0 ? "border-t border-border" : ""}
          >
            <WordRow
              word={word}
              station={index + 1}
              isFound={index < station}
            />
          </View>
        ))}
      </View>
      {station > 0 && (
        <Button
          variant="outline"
          className="self-start"
          onPress={() => router.push("/review")}
        >
          <Text>{t("climb.words.review")}</Text>
        </Button>
      )}
    </View>
  );
}

type WordRowProps = { word: ClimbWord; station: number; isFound: boolean };

function WordRow({ word, station, isFound }: WordRowProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";

  if (!isFound) {
    return (
      <View className="min-h-12 flex-row items-center gap-3 px-4 py-2">
        <Text
          aria-hidden
          className="w-10 text-center text-lg font-extrabold text-muted-foreground"
        >
          ?
        </Text>
        <Text className="flex-1 text-sm font-semibold text-muted-foreground">
          {t("climb.words.hidden", { station })}
        </Text>
      </View>
    );
  }
  return (
    <View
      testID={`climb-word-${station}`}
      className="flex-row items-center gap-3 px-4 py-3"
    >
      <View className="min-w-0 flex-1">
        <View className="flex-row flex-wrap items-baseline gap-x-2.5">
          <Text className="text-[21px] font-extrabold leading-7">
            {word.text}
          </Text>
          {word.reading !== word.text && (
            <Text className="text-sm font-bold text-muted-foreground">
              {word.reading}
            </Text>
          )}
          <Text className="text-[15px] font-extrabold text-primary">
            {isVi ? word.vi : word.en}
          </Text>
        </View>
        <Text className="mt-0.5 text-[15px] leading-6">{word.example}</Text>
        <Text className="text-[13px] font-semibold leading-5 text-muted-foreground">
          {isVi ? word.exampleVi : word.exampleEn}
        </Text>
      </View>
      <ListenButton
        label={t("climb.words.listen", { text: word.text })}
        onPress={() => void pronounce(`${word.text}。${word.example}`)}
      />
    </View>
  );
}

type ListenButtonProps = { label: string; onPress: () => void };

export function ListenButton({ label, onPress }: ListenButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-primary-container active:opacity-75"
    >
      <Icon
        as={Volume2}
        size={20}
        className="text-primary-container-foreground"
      />
    </Pressable>
  );
}
