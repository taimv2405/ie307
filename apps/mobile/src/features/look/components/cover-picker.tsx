import { COVER_STYLES, type CoverStyle, type Drawing } from "@ie307/contracts";
import { Ban, Dices } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { DrawingArt } from "@/components/look/drawing-art";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getStyleName, makeDrawing, makeSeed } from "@/lib/look/style-parts";

import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChoiceTile } from "./choice-tile";

const COLUMNS = 2;
const CHOICES: readonly (CoverStyle | null)[] = [null, ...COVER_STYLES];

type CoverPickerProps = {
  cover: Drawing | null;
  onChange: (cover: Drawing | null) => void;
};

export function CoverPicker({ cover, onChange }: CoverPickerProps) {
  const { t } = useTranslation();
  const tileWidth = useTileWidth(COLUMNS);
  const [seed, setSeed] = useState(() => cover?.seed ?? makeSeed());

  function shuffle() {
    const next = makeSeed();
    setSeed(next);
    if (cover) onChange({ ...cover, seed: next });
  }

  return (
    <FlatList
      data={CHOICES}
      keyExtractor={(style) => style ?? "none"}
      extraData={[cover, seed]}
      numColumns={COLUMNS}
      initialNumToRender={10}
      showsVerticalScrollIndicator={false}
      columnWrapperStyle={{ gap: TILE_GAP, paddingHorizontal: 16 }}
      contentContainerStyle={{ gap: TILE_GAP, paddingBottom: 28 }}
      ListHeaderComponent={
        <View className="px-4 pb-1">
          <Button
            testID="look-cover-shuffle"
            variant="secondary"
            onPress={shuffle}
          >
            <Icon as={Dices} size={18} />
            <Text>{t("look.shuffleCovers")}</Text>
          </Button>
        </View>
      }
      renderItem={({ item }) => (
        <ChoiceTile
          label={item ? getStyleName(item) : t("look.none")}
          selected={(cover?.style ?? null) === item}
          width={tileWidth}
          height={Math.round(tileWidth * 0.42)}
          testID={`look-cover-${item ?? "none"}`}
          onPress={() => onChange(item && makeDrawing(item, seed))}
        >
          {item ? (
            <DrawingArt drawing={makeDrawing(item, seed)} />
          ) : (
            <Icon as={Ban} size={24} className="text-muted-foreground" />
          )}
        </ChoiceTile>
      )}
    />
  );
}
