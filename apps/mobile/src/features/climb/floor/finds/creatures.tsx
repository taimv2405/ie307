import { CLIMB_STATIONS, CLIMB_WORDS, type ClimbWord } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Svg from "react-native-svg";
import { chunk } from "remeda";

import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ReviewButton, WordRow } from "../word-list";
import { CREATURE_ART } from "./creature-art";
import { FindsTitle } from "./finds-title";

const COLUMNS = 5;
/** Down here it is as dark by day as it is by night. */
const WATER = "#0b2454";
const SHADOW = "#1f4384";

/** What lives in the dark: only a shadow until the learner gets there. */
export function Creatures({ station }: { station: number }) {
  const { t } = useTranslation();
  const words = CLIMB_WORDS.deep ?? [];
  const [picked, setPicked] = useState<number | null>(null);
  // Until one is picked, the last one that was found.
  const shown = picked ?? station - 1;
  const word = words[shown];

  return (
    <View className="gap-3">
      <FindsTitle
        title={t("climb.creatures.title")}
        hint={t("climb.creatures.found", {
          found: station,
          all: CLIMB_STATIONS,
        })}
      />
      <View className="gap-2">
        {chunk([...words.entries()], COLUMNS).map((row, index) => (
          <View key={index} className="flex-row gap-2">
            {row.map(([place, entry]) => (
              <CreatureTile
                key={entry.text}
                word={entry}
                station={place + 1}
                isFound={place < station}
                isPicked={place === shown}
                onPick={() => setPicked(place)}
              />
            ))}
          </View>
        ))}
      </View>
      {word ? (
        <View className="overflow-hidden rounded-3xl border-2 border-outline">
          <WordRow word={word} station={shown + 1} isFound />
        </View>
      ) : (
        <Text className="text-sm font-semibold leading-5 text-muted-foreground">
          {t("climb.creatures.first")}
        </Text>
      )}
      {station > 0 && <ReviewButton />}
    </View>
  );
}

type CreatureTileProps = {
  word: ClimbWord;
  station: number;
  isFound: boolean;
  isPicked: boolean;
  onPick: () => void;
};

function CreatureTile({
  word,
  station,
  isFound,
  isPicked,
  onPick,
}: CreatureTileProps) {
  const { t, i18n } = useTranslation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const box = "flex-1 overflow-hidden rounded-[18px] border-[3px]";
  const art = (
    <Svg width="100%" height="100%" viewBox="0 0 62 62">
      {CREATURE_ART[word.text]?.((color) => (isFound ? color : SHADOW))}
    </Svg>
  );

  if (!isFound) {
    return (
      <View
        accessible
        role="img"
        testID={`creature-${station}`}
        aria-label={t("climb.words.hidden", { station })}
        className={cn(box, "border-transparent")}
        style={{ aspectRatio: 1, backgroundColor: WATER }}
      >
        {art}
        <Text className="absolute bottom-0.5 right-1.5 text-xs font-extrabold text-[#bfd8f2]">
          {station}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      role="button"
      testID={`creature-${station}`}
      aria-label={`${word.text}, ${isVi ? word.vi : word.en}`}
      aria-selected={isPicked}
      onPress={onPick}
      className={cn(
        box,
        "active:opacity-80",
        isPicked ? "border-primary" : "border-transparent",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
      style={{ aspectRatio: 1, backgroundColor: WATER }}
    >
      {art}
    </Pressable>
  );
}
