import {
  CARD_FONTS,
  CARD_PAPERS,
  CARD_PATTERNS,
  type CardPaper,
  type CityId,
  COVER_STYLES,
  type Drawing,
  getFloorsForCard,
  MAX_CARD_STAMPS,
  type NameCard,
  SEAL_SHAPES,
} from "@ie307/contracts";
import { router } from "expo-router";
import { Ban, Dices } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, Text as RNText, View } from "react-native";

import { DrawingArt } from "@/components/look/drawing-art";
import { Hanko } from "@/components/name-card/hanko";
import { PaperArt } from "@/components/name-card/paper-art";
import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { CityStamp } from "@/components/stamps/city-stamp";
import { showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { isCleared } from "@/lib/climb/climb-steps";
import { useClimb } from "@/lib/climb/use-climb";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { getStyleName, makeDrawing, makeSeed } from "@/lib/look/style-parts";
import { getKanaName, getSealText } from "@/lib/name-card/resolve-card";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { useStampBook } from "@/lib/stamps/use-stamp-book";

import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChoiceTile } from "./choice-tile";
import { EditorSection } from "./editor-section";
import { KanaNameField } from "./kana-name-field";
import { SealTextField } from "./seal-text-field";

const PLAIN_PAPERS = CARD_PAPERS.filter((paper) => paper !== "cover");
const ROW = { flexDirection: "row", flexWrap: "wrap", gap: TILE_GAP } as const;

type CardEditorProps = {
  name: string;
  card: NameCard;
  paper: CardPaper;
  cover: Drawing | null;
  onChange: (card: NameCard, cover?: Drawing) => void;
  /** Turns the card in the preview, so that a change can be seen. */
  onShowSide: (side: "front" | "back") => void;
};

/** Paper, pattern, letters, seal and stamps of the learner's name card. */
export function CardEditor({
  name,
  card,
  paper,
  cover,
  onChange,
  onShowSide,
}: CardEditorProps) {
  const { t } = useTranslation();
  const hasFont = useCardFonts();
  const climb = useClimb().data;
  const isDark = useColorScheme().colorScheme === "dark";
  const paperWidth = useTileWidth(5);
  const patternWidth = useTileWidth(4);
  const sealWidth = useTileWidth(6);
  const [seed, setSeed] = useState(() => cover?.seed ?? makeSeed());
  const kana = getKanaName(card, name);
  const sealText = getSealText(card, name);

  function change(patch: Partial<NameCard>) {
    onShowSide("front");
    onChange({ ...card, ...patch });
  }

  /** The floor that still has to be cleared for this, if any. */
  function getLock(item: Partial<Pick<NameCard, "paper" | "pattern">>) {
    const [floor] = getFloorsForCard({
      paper: item.paper ?? "washi",
      pattern: item.pattern ?? null,
    });
    return floor && !(climb && isCleared(climb, floor)) ? floor : null;
  }

  /** What a tile says and does while its floor is not cleared. */
  function lockTile(name: string, item: Parameters<typeof getLock>[0]) {
    const lock = getLock(item);
    if (!lock) return { onPress: () => change(item) };
    const names = { name, floor: t(`climb.floors.${lock}`) };
    return {
      lockedLabel: t("climb.card.locked", names),
      onPress: () => showInfoToast(t("climb.card.lockedToast", names)),
    };
  }

  function printCover(drawing: Drawing) {
    onShowSide("front");
    onChange({ ...card, paper: "cover" }, drawing);
  }

  function shuffle() {
    const next = makeSeed();
    setSeed(next);
    if (cover && paper === "cover") printCover({ ...cover, seed: next });
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-6 pb-10 pt-1"
    >
      <EditorSection title={t("nameCard.edit.paper")}>
        <View
          role="radiogroup"
          aria-label={t("nameCard.edit.paper")}
          style={ROW}
        >
          {PLAIN_PAPERS.map((id) => (
            <ChoiceTile
              key={id}
              label={t(`nameCard.papers.${id}`)}
              selected={paper === id}
              width={paperWidth}
              height={Math.round(paperWidth * 0.7)}
              testID={`card-paper-${id}`}
              {...lockTile(t(`nameCard.papers.${id}`), { paper: id })}
            >
              <PaperArt
                paper={id}
                pattern={null}
                cover={null}
                width={paperWidth}
                height={Math.round(paperWidth * 0.7)}
                scale={0.3}
              />
            </ChoiceTile>
          ))}
        </View>
      </EditorSection>

      <EditorSection title={t("nameCard.edit.pattern")}>
        <View
          role="radiogroup"
          aria-label={t("nameCard.edit.pattern")}
          style={ROW}
        >
          {[null, ...CARD_PATTERNS].map((id) => (
            <ChoiceTile
              key={id ?? "none"}
              label={id ? t(`nameCard.patterns.${id}`) : t("look.none")}
              selected={card.pattern === id}
              width={patternWidth}
              height={Math.round(patternWidth * 0.62)}
              testID={`card-pattern-${id ?? "none"}`}
              {...lockTile(id ? t(`nameCard.patterns.${id}`) : "", {
                pattern: id,
              })}
            >
              {id ? (
                <PaperArt
                  paper={paper}
                  pattern={id}
                  cover={cover}
                  width={patternWidth}
                  height={Math.round(patternWidth * 0.62)}
                  scale={0.62}
                />
              ) : (
                <Icon as={Ban} size={20} className="text-muted-foreground" />
              )}
            </ChoiceTile>
          ))}
        </View>
      </EditorSection>

      <EditorSection
        title={t("nameCard.edit.name")}
        hint={t("nameCard.edit.nameHint")}
      >
        <KanaNameField
          kana={card.kana}
          suggestion={getKanaName({ ...card, kana: null }, name)}
          onChange={(next) => change({ kana: next })}
        />
        <View
          role="radiogroup"
          aria-label={t("nameCard.edit.font")}
          style={ROW}
        >
          {CARD_FONTS.map((id) => (
            <ChoiceTile
              key={id}
              label={t(`nameCard.fonts.${id}`)}
              selected={card.font === id}
              width={paperWidth}
              height={46}
              testID={`card-font-${id}`}
              onPress={() => change({ font: id })}
            >
              <RNText
                allowFontScaling={false}
                className="text-foreground"
                style={{
                  fontFamily: hasFont ? CARD_FONT_FAMILY[id] : undefined,
                  fontSize: 21,
                  lineHeight: 28,
                }}
              >
                {[...(kana.split(/[・ ]/).at(-1) || "あア")]
                  .slice(0, 2)
                  .join("")}
              </RNText>
            </ChoiceTile>
          ))}
        </View>
      </EditorSection>

      <EditorSection
        title={t("nameCard.edit.seal")}
        hint={t("nameCard.edit.sealHint")}
      >
        <SealTextField
          name={name}
          kana={kana}
          text={sealText}
          onChange={(text) => change({ seal: { ...card.seal, text } })}
        />
        <View
          role="radiogroup"
          aria-label={t("nameCard.edit.sealShape")}
          style={ROW}
        >
          {[true, false].flatMap((filled) =>
            SEAL_SHAPES.map((shape) => (
              <ChoiceTile
                key={`${shape}-${filled}`}
                label={`${t(`nameCard.shapes.${shape}`)}, ${t(filled ? "nameCard.filled" : "nameCard.outlined")}`}
                isLabelHidden
                selected={
                  card.seal.shape === shape && card.seal.filled === filled
                }
                width={sealWidth}
                testID={`card-seal-${shape}-${filled ? "filled" : "outlined"}`}
                onPress={() =>
                  change({ seal: { ...card.seal, shape, filled } })
                }
              >
                <Hanko
                  text={sealText}
                  shape={shape}
                  filled={filled}
                  font={card.font}
                  hasFont={hasFont}
                  color={isDark ? "#ff6a52" : "#c8321f"}
                  size={Math.min(38, sealWidth * 0.68)}
                />
              </ChoiceTile>
            )),
          )}
        </View>
      </EditorSection>

      <StampPicker
        picked={card.stamps}
        hasFont={hasFont}
        onChange={(stamps) => {
          onShowSide("back");
          onChange({ ...card, stamps });
        }}
      />

      <EditorSection
        title={t("nameCard.edit.art")}
        hint={t("nameCard.edit.artHint")}
        action={
          <Button
            testID="look-cover-shuffle"
            variant="secondary"
            size="sm"
            onPress={shuffle}
          >
            <Icon as={Dices} size={16} />
            <Text>{t("look.shuffle")}</Text>
          </Button>
        }
      >
        <View role="radiogroup" aria-label={t("nameCard.edit.art")} style={ROW}>
          {COVER_STYLES.map((style) => (
            <ChoiceTile
              key={style}
              label={getStyleName(style)}
              selected={paper === "cover" && cover?.style === style}
              width={patternWidth}
              height={Math.round(patternWidth * 0.62)}
              testID={`look-cover-${style}`}
              onPress={() => printCover(makeDrawing(style, seed))}
            >
              <DrawingArt drawing={makeDrawing(style, seed)} />
            </ChoiceTile>
          ))}
        </View>
      </EditorSection>
    </ScrollView>
  );
}

type StampPickerProps = {
  picked: CityId[];
  hasFont: boolean;
  onChange: (stamps: CityId[]) => void;
};

function StampPicker({ picked, hasFont, onChange }: StampPickerProps) {
  const { t, i18n } = useTranslation();
  const { data } = useStampBook();
  const isDark = useColorScheme().colorScheme === "dark";
  const width = useTileWidth(4);
  const language = toAppLanguage(i18n.resolvedLanguage);
  const stamps = data?.stamps ?? [];

  function toggle(city: CityId) {
    // Picking one more than fits lets go of the one picked first.
    onChange(
      picked.includes(city)
        ? picked.filter((id) => id !== city)
        : [...picked, city].slice(-MAX_CARD_STAMPS),
    );
  }

  return (
    <EditorSection
      title={t("nameCard.edit.stamps")}
      hint={
        stamps.length > 0
          ? t("nameCard.edit.stampsHint", { max: MAX_CARD_STAMPS })
          : t("stamps.how")
      }
      action={
        <Button
          testID="card-open-stamps"
          variant="secondary"
          size="sm"
          onPress={() => router.push("/stamps")}
        >
          <Text>{t("stamps.title")}</Text>
        </Button>
      }
    >
      {stamps.length > 0 && (
        <View style={ROW}>
          {stamps.map(({ city }) => (
            <ChoiceTile
              key={city}
              role="checkbox"
              label={getCityName(city, language).name}
              selected={picked.includes(city)}
              width={width}
              testID={`card-stamp-${city}`}
              onPress={() => toggle(city)}
            >
              <CityStamp
                city={city}
                size={width * 0.8}
                isPaperDark={isDark}
                hasFont={hasFont}
              />
            </ChoiceTile>
          ))}
        </View>
      )}
    </EditorSection>
  );
}
