import {
  createRallySentence,
  getRallyText,
  isRallySpecial,
  RALLY_SPECIALS,
  type RallyPoint,
  type RallyState,
  type RallyVerb,
  RALLY_VERBS,
  renderRally,
  translateRally,
} from "@ie307/contracts";
import { Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { PieceCard } from "./piece-shelf";
import { RallyParts } from "./sentence-tiles";

export function RallyRecap({
  state,
  myUserId,
}: {
  state: RallyState;
  myUserId: number;
}) {
  const { t } = useTranslation();
  const sentences = state.past.map(({ sentence }) => sentence);
  if (sentences.length === 0) return null;

  const pieces = sentences.flatMap((sentence) => sentence.pieces);
  const used = new Set(pieces.filter(isRallySpecial).map(({ type }) => type));
  const specials = RALLY_SPECIALS.filter((special) => used.has(special));
  const said = new Set<RallyVerb>([
    ...sentences.map(({ verb }) => verb),
    ...pieces.flatMap((piece) => (piece.type === "before" ? [piece.verb] : [])),
  ]);
  const verbs = RALLY_VERBS.filter((verb) => said.has(verb));

  return (
    <View testID="rally-recap" className="gap-5">
      <View className="gap-2">
        <Text role="heading" className="text-lg font-extrabold">
          {t("games.rally.recap.sentences")}
        </Text>
        {state.past.map((point, index) => (
          <PointRow
            key={index}
            point={point}
            isWon={point.winnerId === myUserId}
          />
        ))}
      </View>
      <View className="gap-2">
        <Text role="heading" className="text-lg font-extrabold">
          {t("games.rally.recap.verbs")}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {verbs.map((verb) => (
            <VerbChip key={verb} verb={verb} />
          ))}
        </View>
      </View>
      {specials.length > 0 && (
        <View className="gap-2">
          <Text role="heading" className="text-lg font-extrabold">
            {t("games.rally.recap.pieces")}
          </Text>
          {specials.map((special) => (
            <PieceCard key={special} special={special} />
          ))}
        </View>
      )}
    </View>
  );
}

function PointRow({
  point: { sentence },
  isWon,
}: {
  point: RallyPoint;
  isWon: boolean;
}) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const text = getRallyText(sentence);

  return (
    <Pressable
      role="button"
      aria-label={t("games.listen", { word: text })}
      onPress={() => void pronounce(text)}
      className="flex-row items-center gap-3 rounded-2xl border-2 border-outline bg-card px-3 py-2.5 active:bg-muted"
    >
      <View className="min-w-0 flex-1 gap-1.5">
        <Text
          className={cn(
            "self-start rounded-full px-2 py-0.5 text-[11px] font-extrabold",
            isWon
              ? "bg-success-container text-success"
              : "bg-destructive-container text-destructive",
          )}
        >
          {t(isWon ? "games.rally.recap.won" : "games.rally.recap.lost")}
        </Text>
        <View className="flex-row flex-wrap gap-x-2 gap-y-1">
          {renderRally(sentence).map(({ id, parts }) => (
            <RallyParts key={id} parts={parts} isSmall />
          ))}
        </View>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {translateRally(sentence, toAppLanguage(i18n.resolvedLanguage))}
        </Text>
      </View>
      <Icon as={Volume2} size={18} className="text-primary" />
    </Pressable>
  );
}

function VerbChip({ verb }: { verb: RallyVerb }) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const { parts } = renderRally(createRallySentence(verb, "cat", "dog")).at(
    -1,
  )!;
  const word = parts.map(({ text }) => text).join("");

  return (
    <Pressable
      role="button"
      aria-label={t("games.listen", { word })}
      onPress={() => void pronounce(word)}
      className="items-center rounded-2xl border-2 border-outline bg-card px-3 pb-2 pt-1 active:bg-muted"
    >
      <RallyParts parts={parts} isSmall />
      <Text className="text-xs font-bold text-muted-foreground">
        {t(`games.rally.actions.${verb}`)}
      </Text>
    </Pressable>
  );
}
