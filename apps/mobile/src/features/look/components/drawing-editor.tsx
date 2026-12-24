import {
  DRAWING_STYLE_GROUPS,
  type Drawing,
  type DrawingStyle,
  type DrawingStyleGroup,
} from "@ie307/contracts";
import { Ban, Dices } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { DrawingArt } from "@/components/look/drawing-art";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useLoadedStyle } from "@/lib/look/draw";
import {
  getStyleGroup,
  getStyleName,
  listColors,
  listParts,
  makeDrawing,
  type PartName,
} from "@/lib/look/style-parts";

import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChipRow } from "./chip-row";
import { ChoiceTile } from "./choice-tile";
import { SwatchRow } from "./swatch-row";

const GROUPS = Object.keys(DRAWING_STYLE_GROUPS) as DrawingStyleGroup[];
const COLUMNS = 4;
const STYLE_TILE = 76;

type DrawingEditorProps = {
  drawing: Drawing;
  onChange: (drawing: Drawing) => void;
};

export function DrawingEditor({ drawing, onChange }: DrawingEditorProps) {
  const { t } = useTranslation();
  const tileWidth = useTileWidth(COLUMNS);
  const [group, setGroup] = useState(() => getStyleGroup(drawing.style));
  const [tab, setTab] = useState<PartName | "colors" | null>(null);
  // What was made in each style, so trying another one loses nothing.
  const [drafts, setDrafts] = useState<Partial<Record<DrawingStyle, Drawing>>>(
    {},
  );

  const loaded = useLoadedStyle(drawing.style);
  const style = loaded === "failed" ? null : loaded;
  const parts = style ? listParts(style) : [];
  const colors = style ? listColors(style) : [];
  const part = parts.find(({ name }) => name === tab);
  const activePart = part ?? (tab === "colors" ? undefined : parts[0]);
  const partName = activePart?.name ?? null;
  const activeTab = partName ?? "colors";

  function pickStyle(next: DrawingStyle) {
    if (next === drawing.style) return;
    setDrafts({ ...drafts, [drawing.style]: drawing });
    onChange(drafts[next] ?? makeDrawing(next, drawing.seed));
  }

  function withVariant(variant: string | null): Drawing {
    if (!partName) return drawing;
    return { ...drawing, parts: { ...drawing.parts, [partName]: variant } };
  }

  const header = (
    <View className="gap-3 pb-3">
      <ChipRow
        label={t("look.styles")}
        value={group}
        options={GROUPS.map((value) => ({
          value,
          label: t(`look.groups.${value}`),
        }))}
        onChange={setGroup}
      />
      <FlatList
        key={group}
        horizontal
        data={DRAWING_STYLE_GROUPS[group] as readonly DrawingStyle[]}
        keyExtractor={(name) => name}
        extraData={drawing}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={6}
        contentContainerClassName="gap-2.5 px-4"
        renderItem={({ item }) => (
          <ChoiceTile
            label={getStyleName(item)}
            selected={item === drawing.style}
            width={STYLE_TILE}
            testID={`look-style-${item}`}
            onPress={() => pickStyle(item)}
          >
            <DrawingArt
              drawing={
                item === drawing.style
                  ? drawing
                  : (drafts[item] ?? makeDrawing(item, drawing.seed))
              }
            />
          </ChoiceTile>
        )}
      />
      <View className="px-4">
        <Button
          testID="look-shuffle"
          variant="secondary"
          onPress={() => onChange(makeDrawing(drawing.style))}
        >
          <Icon as={Dices} size={18} />
          <Text>{t("look.shuffle")}</Text>
        </Button>
      </View>
      {parts.length > 0 && (
        <ChipRow
          label={t("look.partsLabel")}
          value={activeTab}
          options={[
            ...parts.map(({ name }) => ({
              value: name,
              label: t(`look.parts.${name}`),
            })),
            ...(colors.length > 0
              ? [{ value: "colors" as const, label: t("look.colorsLabel") }]
              : []),
          ]}
          onChange={setTab}
        />
      )}
      {!partName && colors.length > 0 && (
        <View className="gap-4 pt-1">
          {colors.map(({ name, values }) => (
            <SwatchRow
              key={`${drawing.style}-${name}`}
              name={name}
              label={t(`look.colors.${name}`)}
              values={values}
              value={drawing.colors[name] ?? null}
              onChange={(color) =>
                onChange({
                  ...drawing,
                  colors: { ...drawing.colors, [name]: color },
                })
              }
            />
          ))}
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      data={activePart?.variants ?? []}
      keyExtractor={(variant) => variant ?? "none"}
      extraData={drawing}
      numColumns={COLUMNS}
      initialNumToRender={12}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header}
      columnWrapperStyle={{ gap: TILE_GAP, paddingHorizontal: 16 }}
      contentContainerStyle={{ gap: TILE_GAP, paddingBottom: 28 }}
      renderItem={({ item, index }) =>
        // No `!` here: React Compiler would trust it and drop the null checks
        // on the part above, which is missing while a style loads.
        partName && (
          <ChoiceTile
            isLabelHidden
            label={
              item === null
                ? t("look.none")
                : `${t(`look.parts.${partName}`)} ${index + 1}`
            }
            selected={drawing.parts[partName] === item}
            width={tileWidth}
            testID={`look-variant-${item ?? "none"}`}
            onPress={() => onChange(withVariant(item))}
          >
            {item === null ? (
              <Icon as={Ban} size={26} className="text-muted-foreground" />
            ) : (
              <DrawingArt drawing={withVariant(item)} />
            )}
          </ChoiceTile>
        )
      }
    />
  );
}
