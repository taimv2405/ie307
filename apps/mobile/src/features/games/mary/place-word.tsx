import {
  MARY_PLACES,
  type MaryPlaceId,
  toReading,
  toWord,
} from "@ie307/contracts";
import { Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

import { RubyText } from "./night-text";

type PlaceWordProps = { placeId: MaryPlaceId; size?: number };

export function PlaceWord({ placeId, size = 30 }: PlaceWordProps) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const { parts, ...place } = MARY_PLACES[placeId];
  const word = toWord(parts);

  return (
    <Pressable
      role="button"
      testID={`mary-word-${placeId}`}
      aria-label={t("mary.place.listen", {
        word: toReading(parts),
        meaning: place[toAppLanguage(i18n.resolvedLanguage)],
      })}
      onPress={() => void pronounce(word)}
      className="flex-row items-center gap-3 rounded-2xl active:opacity-70"
    >
      <View className="min-w-0 flex-1">
        <RubyText parts={parts} size={size} />
        <Text className="text-[13px] leading-5 text-muted-foreground">
          {`${place.romaji} · ${place[toAppLanguage(i18n.resolvedLanguage)]}`}
        </Text>
      </View>
      <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
        <Icon as={Volume2} size={18} />
      </View>
    </Pressable>
  );
}
