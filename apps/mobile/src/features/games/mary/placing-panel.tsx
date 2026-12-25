import {
  MARY_PLACES,
  type MaryPlaceId,
  type MaryState,
} from "@ie307/contracts";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";

import { RubyText } from "./night-text";
import { PLACE_PICTURES } from "./place-pictures";

type PlacingPanelProps = {
  game: MaryState;
  hand: readonly MaryPlaceId[];
  partnerName: string;
  onChoose: (id: MaryPlaceId) => void;
};

export function PlacingPanel({
  game,
  hand,
  partnerName,
  onChoose,
}: PlacingPanelProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const known = new Set(
    game.partner.map.flatMap(({ places }) =>
      places.filter(({ isKnown }) => isKnown).map(({ id }) => id),
    ),
  );

  return (
    <View testID="mary-placing" className="gap-3">
      <View>
        <Text role="heading" className="text-lg font-black leading-6">
          {t("mary.placing.title")}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {t(`mary.placing.hint.${game.partner.haunting}`, {
            name: partnerName,
          })}
        </Text>
      </View>
      <View className="flex-row gap-2">
        {hand.map((id) => (
          <Pressable
            key={id}
            role="button"
            testID={`mary-hand-${id}`}
            onPress={() => onChoose(id)}
            className="min-w-0 flex-1 items-center gap-1 rounded-3xl border border-outline bg-card px-1 pb-3 pt-3 active:opacity-70"
          >
            <Image
              source={PLACE_PICTURES[id]}
              style={{ width: 54, height: 54 }}
              contentFit="contain"
              accessible={false}
            />
            <RubyText
              parts={MARY_PLACES[id].parts}
              size={MARY_PLACES[id].parts.length > 1 ? 15 : 18}
              isCentered
            />
            <Text
              className="text-center text-xs leading-4 text-muted-foreground"
              maxFontSizeMultiplier={1.3}
            >
              {MARY_PLACES[id][language]}
            </Text>
            <Text
              className={
                known.has(id)
                  ? "mt-auto pt-1 text-center text-[11px] font-bold leading-4 text-muted-foreground"
                  : "mt-auto pt-1 text-center text-[11px] font-extrabold leading-4 text-warm"
              }
              maxFontSizeMultiplier={1.3}
            >
              {t(known.has(id) ? "mary.placing.known" : "mary.placing.new")}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
