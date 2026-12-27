import { CLIMB_STATIONS, CLIMB_WORDS, type ClimbWord } from "@ie307/contracts";
import { Lock, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Svg from "react-native-svg";
import { chunk } from "remeda";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ReviewButton } from "../word-list";
import { FindsTitle } from "./finds-title";
import { TREASURE_BOX, TreasureArt } from "./treasure-art";

/** What was in the hold of the ship, with the words that count it. */
export function Treasures({ station }: { station: number }) {
  const { t } = useTranslation();
  const words = CLIMB_WORDS.ship ?? [];
  const missing = words.length - station;

  return (
    <View className="gap-3">
      <FindsTitle
        title={t("climb.treasures.title")}
        hint={t("climb.treasures.found", {
          found: station,
          all: CLIMB_STATIONS,
        })}
      />
      {chunk([...words.slice(0, station).entries()], 2).map((row, index) => (
        <View key={index} className="flex-row gap-3">
          {row.map(([place, word]) => (
            <TreasureCard key={word.text} word={word} station={place + 1} />
          ))}
          {row.length === 1 && <View className="flex-1" />}
        </View>
      ))}
      {missing > 0 && (
        <View className="min-h-13 flex-row items-center gap-3 rounded-[20px] bg-muted px-4 py-3">
          <Icon as={Lock} size={18} className="text-muted-foreground" />
          <Text className="flex-1 text-sm font-bold leading-5 text-muted-foreground">
            {t("climb.treasures.next", {
              count: missing,
              station: station + 1,
            })}
          </Text>
        </View>
      )}
      {station > 0 && <ReviewButton />}
    </View>
  );
}

type TreasureCardProps = { word: ClimbWord; station: number };

function TreasureCard({ word, station }: TreasureCardProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const meaning = isVi ? word.vi : word.en;
  const example = isVi ? word.exampleVi : word.exampleEn;

  return (
    <Pressable
      role="button"
      testID={`treasure-${station}`}
      aria-label={`${t("climb.words.listen", { text: word.text })}. ${meaning}. ${word.example} ${example}`}
      onPress={() => void pronounce(`${word.text}。${word.example}`)}
      className={cn(
        "flex-1 overflow-hidden rounded-[20px] border-2 border-outline bg-card active:opacity-85",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <View style={{ aspectRatio: TREASURE_BOX.width / TREASURE_BOX.height }}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${TREASURE_BOX.width} ${TREASURE_BOX.height}`}
        >
          <TreasureArt text={word.text} count={station} />
        </Svg>
      </View>
      <View className="gap-1 px-3 pb-3 pt-2">
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1">
            <Text className="text-xl font-extrabold leading-7">
              {word.text}
            </Text>
            <Text className="text-[13px] font-bold leading-[18px] text-muted-foreground">
              {word.reading}
            </Text>
          </View>
          <Icon as={Volume2} size={20} className="text-primary" />
        </View>
        <Text className="text-sm font-extrabold leading-5 text-primary">
          {meaning}
        </Text>
        <Text className="text-[15px] leading-[22px]">{word.example}</Text>
        <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
          {example}
        </Text>
      </View>
    </Pressable>
  );
}
