import { type ProfileSeason, SEASONS } from "@ie307/contracts";
import { Ban } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

import { SeasonScene } from "@/components/season/season-scene";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getSeasonOf } from "@/lib/look/season";

import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChoiceTile } from "./choice-tile";

const CHOICES: readonly (ProfileSeason | null)[] = [null, "auto", ...SEASONS];

type SeasonPickerProps = {
  season: ProfileSeason | null;
  onChange: (season: ProfileSeason | null) => void;
};

export function SeasonPicker({ season, onChange }: SeasonPickerProps) {
  const { t } = useTranslation();
  const width = useTileWidth(2);
  const now = getSeasonOf(new Date());

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerClassName="gap-3 px-4 pb-10 pt-1"
    >
      <Text className="text-[13px] font-semibold text-muted-foreground">
        {t("season.hint")}
      </Text>
      <View
        role="radiogroup"
        aria-label={t("look.tabs.season")}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: TILE_GAP }}
      >
        {CHOICES.map((choice) => (
          <ChoiceTile
            key={choice ?? "none"}
            label={
              choice === "auto"
                ? t("season.auto", { season: t(`season.names.${now}`) })
                : choice
                  ? t(`season.names.${choice}`)
                  : t("look.none")
            }
            selected={season === choice}
            width={width}
            height={Math.round(width * 0.56)}
            testID={`look-season-${choice ?? "none"}`}
            onPress={() => onChange(choice)}
          >
            {choice ? (
              <SeasonScene
                season={choice === "auto" ? now : choice}
                isPreview
              />
            ) : (
              <Icon as={Ban} size={24} className="text-muted-foreground" />
            )}
          </ChoiceTile>
        ))}
      </View>
    </ScrollView>
  );
}
