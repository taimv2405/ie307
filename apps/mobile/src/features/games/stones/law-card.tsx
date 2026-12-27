import type { StonesColumn, StonesLaw } from "@ie307/contracts";
import { ArrowRight, TriangleAlert, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

import { writeViet } from "./law-text";
import { useStonesColors } from "./stones-colors";

type LawCardProps = {
  column: StonesColumn;
  myUserId: number;
  partnerName: string;
};

export function LawCard({ column, myUserId, partnerName }: LawCardProps) {
  const { t, i18n } = useTranslation();
  const colors = useStonesColors();
  const pronounce = usePronunciation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { word, syllables, stones, opened } = column;
  if (!opened) return null;

  const { byId, points, readings, falseFriend, laws, falseLaw } = opened;
  const toLawText = (law: Pick<StonesLaw, "part" | "viet">) =>
    writeViet(law) || t("games.stones.law.noConsonant");
  const toRowText = (sound: string) => sound || t("games.stones.law.vowelRow");

  return (
    <View
      testID={`stones-law-${word}`}
      className="gap-2 rounded-[28px] border-2 p-3.5"
      style={{ backgroundColor: colors.panel, borderColor: colors.panelEdge }}
    >
      <Text
        className="text-center text-[15px] font-black"
        style={{ color: byId === null ? colors.inkSoft : colors.reading }}
      >
        {byId === null
          ? t("games.stones.law.openedNobody")
          : byId === myUserId
            ? t("games.stones.law.openedYou", { points })
            : t("games.stones.law.openedThem", { name: partnerName, points })}
      </Text>

      <Pressable
        role="button"
        aria-label={t("games.listen", { word })}
        onPress={() => void pronounce(word)}
        className="flex-row items-center justify-center gap-4 rounded-3xl px-4 py-1 active:opacity-80"
        style={{ backgroundColor: colors.glow }}
      >
        {Array.from(word).map((kanji, index) => (
          <View key={index} className="items-center">
            <Text
              maxFontSizeMultiplier={1.3}
              className="text-[15px] font-black leading-[20px]"
              style={{ color: colors.onGlow }}
            >
              {readings[index]}
            </Text>
            <Text
              allowFontScaling={false}
              className="text-[36px] font-black leading-[46px]"
              style={{ color: colors.onGlow }}
            >
              {kanji}
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              className="text-[13px] font-extrabold uppercase"
              style={{ color: colors.onGlow }}
            >
              {syllables[index]}
            </Text>
          </View>
        ))}
        <Icon as={Volume2} size={22} color={colors.onGlow} />
      </Pressable>

      <Text
        className="text-center text-[17px] font-extrabold"
        style={{ color: colors.ink }}
      >
        {opened[language]}
      </Text>
      {falseFriend && (
        <View
          testID="stones-false-friend"
          className="flex-row gap-2.5 rounded-2xl px-3 py-1.5"
          style={{ backgroundColor: colors.glowSoft }}
        >
          <Icon
            as={TriangleAlert}
            size={18}
            color={colors.reading}
            style={{ marginTop: 2 }}
          />
          <View className="min-w-0 flex-1">
            <Text
              className="text-[13px] font-black"
              style={{ color: colors.reading }}
            >
              {t("games.stones.law.falseFriend")}
            </Text>
            <Text
              className="text-[13px] font-semibold leading-[18px]"
              style={{ color: colors.ink }}
            >
              {falseFriend}
            </Text>
          </View>
        </View>
      )}

      <Text className="text-[14px] font-black" style={{ color: colors.ink }}>
        {t("games.stones.law.why")}
      </Text>
      <View className="gap-1.5">
        {laws.map((law) => {
          const { kanji, syllable, reading } = stones[law.stone];
          return (
            <View key={law.stone} className="flex-row items-center gap-3">
              <StoneChip kanji={kanji} syllable={syllable} reading={reading} />
              <View className="min-w-0 flex-1">
                <View className="flex-row flex-wrap items-center gap-1.5">
                  <Text
                    className="text-[15px] font-black"
                    style={{ color: colors.ink }}
                  >
                    {toLawText(law)}
                  </Text>
                  <Icon as={ArrowRight} size={14} color={colors.inkSoft} />
                  <Text
                    className="text-[15px] font-black"
                    style={{ color: colors.reading }}
                  >
                    {toRowText(law.sound)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <View
                    className="h-1.5 flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: colors.slot }}
                  >
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round((law.hits / law.total) * 100)}%`,
                        backgroundColor: colors.glow,
                      }}
                    />
                  </View>
                  <Text
                    className="text-[11.5px] font-bold"
                    style={{ color: colors.inkSoft }}
                  >
                    {t("games.stones.law.holds", {
                      hits: law.hits,
                      total: law.total,
                    })}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
        <View
          testID="stones-false-stone"
          className="flex-row items-center gap-3 rounded-2xl p-1.5"
          style={{ backgroundColor: colors.badSoft }}
        >
          <StoneChip {...stones[falseLaw.stone]} isFalse />
          <View className="min-w-0 flex-1">
            <Text
              className="text-[13px] font-black"
              style={{ color: colors.bad }}
            >
              {t("games.stones.law.falseStone")}
            </Text>
            <Text
              className="text-[13px] font-semibold leading-[18px]"
              style={{ color: colors.ink }}
            >
              {t("games.stones.law.broken", {
                viet: toLawText(falseLaw),
                sound: falseLaw.sound || t("games.stones.law.vowel"),
                expected: toRowText(falseLaw.expected),
              })}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

type StoneChipProps = {
  kanji: string;
  syllable: string;
  reading: string | null;
  isFalse?: boolean;
};

function StoneChip({
  kanji,
  syllable,
  reading,
  isFalse = false,
}: StoneChipProps) {
  const colors = useStonesColors();
  return (
    <View
      className="w-[104px] flex-row items-center gap-2 rounded-xl border-2 px-2"
      style={{
        backgroundColor: colors.slab,
        borderColor: isFalse ? colors.bad : colors.slabEdge,
        borderStyle: isFalse ? "dashed" : "solid",
      }}
    >
      <Text
        allowFontScaling={false}
        className="text-[22px] font-black leading-[32px]"
        style={{
          color: isFalse ? colors.bad : colors.ink,
          textDecorationLine: isFalse ? "line-through" : "none",
        }}
      >
        {kanji}
      </Text>
      <View className="shrink">
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          className="text-[13px] font-black leading-[17px]"
          style={{ color: isFalse ? colors.bad : colors.reading }}
        >
          {reading}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          className="text-[9.5px] font-extrabold uppercase leading-[13px]"
          style={{ color: colors.inkSoft }}
        >
          {syllable}
        </Text>
      </View>
    </View>
  );
}
