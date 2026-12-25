import {
  attachRally,
  getRallyActions,
  getRallyModifier,
  getRallyName,
  getRallyOrderProblem,
  type RallyArrow,
  type RallyChunkId,
  type RallyPiece,
  type RallyPoint,
  type RallySentence,
  type RallyState,
  renderRallyPiece,
  translateRally,
} from "@ie307/contracts";
import { Image } from "expo-image";
import {
  ArrowRight,
  Check,
  Clapperboard,
  Eraser,
  Send,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Vibration,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { ActStage } from "./act-stage";
import { BALL_MS } from "./ball";
import { PieceCard } from "./piece-shelf";
import { PlayStage } from "./play-stage";
import { ACTION_ART, PUPPET_ART } from "./rally-art";
import { RallyParts, SentenceTiles } from "./sentence-tiles";
import { useTimeUp } from "./use-time-up";

const popIn = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.92 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

function useTranslated(sentence: RallySentence) {
  const { i18n } = useTranslation();
  return translateRally(sentence, toAppLanguage(i18n.resolvedLanguage));
}

function getCurtainKey({ past, phase }: RallyState) {
  return `${past.length}-${phase === "reveal"}`;
}

type ActViewProps = {
  state: RallyState;
  endsAt: number | null;
  isSending: boolean;
  onAct: (arrows: RallyArrow[], isTimeUp: boolean) => void;
};

export function ActView({ state, endsAt, isSending, onAct }: ActViewProps) {
  const { t } = useTranslation();
  const [arrows, setArrows] = useState<RallyArrow[]>([]);
  const { sentence, sides } = state;
  const hasOrder = sides.some(({ owned }) => owned.includes("causative"));

  useEffect(() => {
    const timer = setTimeout(() => Vibration.vibrate(35), BALL_MS);
    return () => clearTimeout(timer);
  }, []);
  useTimeUp(endsAt, () => {
    if (!isSending) onAct(arrows, true);
  });

  return (
    <>
      <SentenceTiles sentence={sentence} isArriving />
      <ActStage
        curtainKey={getCurtainKey(state)}
        arrows={arrows}
        actions={getRallyActions(sentence, hasOrder)}
        isLocked={isSending}
        onChange={setArrows}
      />
      <Text
        testID="rally-hint"
        className="min-h-9 text-center text-[13px] font-bold leading-[18px] text-muted-foreground"
      >
        {t(arrows.length === 0 ? "games.rally.drag" : "games.rally.stampHint")}
      </Text>
      <View className="flex-row gap-2.5">
        <Pressable
          role="button"
          testID="rally-clear"
          aria-label={t("games.rally.clear")}
          disabled={arrows.length === 0 || isSending}
          onPress={() => setArrows([])}
          className={cn(
            "h-13 w-14 items-center justify-center rounded-2xl bg-muted active:opacity-70",
            arrows.length === 0 && "opacity-45",
          )}
        >
          <Icon as={Eraser} size={20} className="text-primary" />
        </Pressable>
        <Button
          testID="rally-act"
          className="h-13 flex-1 sm:h-13"
          disabled={arrows.length === 0 || isSending}
          onPress={() => onAct(arrows, false)}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Icon
              as={Clapperboard}
              size={19}
              className="text-primary-foreground"
            />
          )}
          <Text className="text-lg font-black">{t("games.rally.act")}</Text>
        </Button>
      </View>
    </>
  );
}

type AttachViewProps = {
  state: RallyState;
  isSending: boolean;
  onHit: (offer: number | null, order: RallyChunkId[]) => void;
};

export function AttachView({ state, isSending, onHit }: AttachViewProps) {
  const { t } = useTranslation();
  const offers = state.offers ?? [];
  const [draft, setDraft] = useState<{
    offer: number | null;
    sentence: RallySentence;
  }>({ offer: null, sentence: state.sentence });
  const [problem, setProblem] = useState<"before" | "companion" | null>(null);
  const isServe = state.hits === 0;
  const canHit = draft.offer !== null || offers.length === 0;
  const meaning = useTranslated(draft.sentence);

  function pick(offer: number) {
    setProblem(null);
    setDraft(
      offer === draft.offer
        ? { offer: null, sentence: state.sentence }
        : { offer, sentence: attachRally(state.sentence, offers[offer]) },
    );
  }

  function move(from: RallyChunkId, to: RallyChunkId) {
    const { order } = draft.sentence;
    const rest = order.filter((id) => id !== from);
    const index = order.indexOf(to);
    const next = [...rest.slice(0, index), from, ...rest.slice(index)];
    const reason = getRallyOrderProblem(next);
    setProblem(reason);
    if (reason === null) {
      setDraft({ ...draft, sentence: { ...draft.sentence, order: next } });
    }
  }

  return (
    <>
      <Text
        testID="rally-status"
        accessibilityLiveRegion="polite"
        className="text-center text-base font-black"
      >
        {t(isServe ? "games.rally.serve" : "games.rally.return")}
      </Text>
      <SentenceTiles sentence={draft.sentence} onMove={move} />
      <View className="gap-0.5" accessibilityLiveRegion="polite">
        <Text
          testID="rally-meaning"
          className="text-center text-sm font-extrabold leading-5 text-primary"
        >
          {meaning}
        </Text>
        <Text
          testID="rally-order-hint"
          className={cn(
            "text-center text-xs leading-[17px]",
            problem ? "font-bold text-destructive" : "text-muted-foreground",
          )}
        >
          {problem
            ? t(`games.rally.orderProblem.${problem}`)
            : t("games.rally.reorder")}
        </Text>
      </View>
      <PlayStage
        sentence={draft.sentence}
        curtainKey={getCurtainKey(state)}
        minHeight={130}
      />
      {offers.length > 0 ? (
        <View
          testID="rally-offers"
          className="flex-row flex-wrap justify-center gap-2"
        >
          {offers.map((piece, index) => (
            <OfferChip
              key={index}
              index={index}
              piece={piece}
              sentence={state.sentence}
              isOn={draft.offer === index}
              isLocked={isSending}
              onPress={() => pick(index)}
            />
          ))}
        </View>
      ) : (
        <Text className="text-center text-[13px] font-bold text-muted-foreground">
          {t("games.rally.nothingFits")}
        </Text>
      )}
      <Button
        testID="rally-hit"
        className="h-13 sm:h-13"
        disabled={!canHit || isSending}
        onPress={() => onHit(draft.offer, draft.sentence.order)}
      >
        {isSending ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Icon as={Send} size={18} className="text-primary-foreground" />
        )}
        <Text className="text-lg font-black">
          {t(isServe ? "games.rally.hitServe" : "games.rally.hitReturn")}
        </Text>
      </Button>
    </>
  );
}

type OfferChipProps = {
  index: number;
  piece: RallyPiece;
  sentence: RallySentence;
  isOn: boolean;
  isLocked: boolean;
  onPress: () => void;
};

function OfferChip({
  index,
  piece,
  sentence,
  isOn,
  isLocked,
  onPress,
}: OfferChipProps) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const isSpecial = piece.type !== "modifier";
  const groups = renderRallyPiece(sentence, piece);
  const label = isSpecial
    ? t(`games.rally.pieces.${piece.type}.name`)
    : getRallyName(piece.puppet, toAppLanguage(i18n.resolvedLanguage));

  return (
    <Animated.View
      style={{
        animationName: popIn,
        animationDuration: ms(420),
        animationDelay: ms(index * 60),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
    >
      <Pressable
        role="button"
        testID={`rally-offer-${index}`}
        aria-label={`${groups
          .flat()
          .map(({ text }) => text)
          .join("")}, ${label}`}
        aria-selected={isOn}
        disabled={isLocked}
        onPress={onPress}
        className={cn(
          "min-h-[58px] min-w-[104px] items-center justify-center rounded-2xl border-2 border-b-4 px-2.5 pb-1 active:opacity-80",
          isSpecial
            ? "border-[#D9971B] bg-warm-container"
            : "border-outline bg-card",
          isOn && "border-primary bg-primary-container",
        )}
      >
        <View className="flex-row items-end gap-1.5">
          {groups.map((parts, group) => (
            <RallyParts key={group} parts={parts} isSmall />
          ))}
        </View>
        <Text
          numberOfLines={1}
          className="text-[11px] font-bold leading-4 text-muted-foreground"
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

type WaitViewProps = { state: RallyState; partnerName: string };

export function WaitView({ state, partnerName }: WaitViewProps) {
  const { t } = useTranslation();
  const isActing = state.phase === "act";
  const meaning = useTranslated(state.sentence);
  const status = isActing ? "acting" : state.hits === 0 ? "serving" : "right";

  return (
    <>
      <SentenceTiles sentence={state.sentence} />
      {isActing && (
        <Text
          testID="rally-meaning"
          className="text-center text-sm font-extrabold leading-5 text-primary"
        >
          {meaning}
        </Text>
      )}
      <PlayStage
        sentence={state.sentence}
        curtainKey={getCurtainKey(state)}
        isShown={isActing}
        minHeight={230}
      />
      <View className="h-13 flex-row items-center justify-center gap-2.5 rounded-2xl bg-muted px-3">
        <ActivityIndicator size="small" />
        <Text
          testID="rally-status"
          accessibilityLiveRegion="polite"
          className="shrink text-center text-[15px] font-extrabold"
        >
          {t(`games.rally.waiting.${status}`, { name: partnerName })}
        </Text>
      </View>
    </>
  );
}

type RevealViewProps = {
  state: RallyState;
  myUserId: number;
  partnerName: string;
  isSending: boolean;
  onNext: () => void;
};

export function RevealView({
  state,
  myUserId,
  partnerName,
  isSending,
  onNext,
}: RevealViewProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const point = state.past[state.past.length - 1];
  const isLost = point.loserId === myUserId;
  const isReady = state.readyIds.includes(myUserId);
  const meaning = useTranslated(point.sentence);
  const headline = isLost ? "lost" : "won";

  return (
    <>
      <PlayStage
        sentence={point.sentence}
        curtainKey={getCurtainKey(state)}
        minHeight={210}
      />
      <ScrollView
        className="max-h-[52%] grow-0"
        contentContainerClassName="gap-3 pb-1"
        showsVerticalScrollIndicator={false}
      >
        <SentenceTiles sentence={point.sentence} />
        <Text
          testID="rally-meaning"
          className="text-center text-base font-extrabold leading-6 text-primary"
        >
          {meaning}
        </Text>
        <Animated.View
          style={{
            animationName: popIn,
            animationDuration: ms(460),
            animationDelay: ms(300),
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "both",
          }}
        >
          <View
            testID="rally-verdict"
            accessibilityLiveRegion="assertive"
            className={cn(
              "gap-2 rounded-2xl p-3",
              isLost ? "bg-destructive-container" : "bg-success-container",
            )}
          >
            <Text
              className={cn(
                "text-base font-black",
                isLost ? "text-destructive" : "text-success",
              )}
            >
              {point.mistake
                ? t(`games.rally.reveal.${headline}`, { name: partnerName })
                : t(`games.rally.reveal.limit.${headline}`, {
                    name: partnerName,
                  })}
            </Text>
            {point.mistake && (
              <>
                <Mistake point={point} />
                <Drawn
                  arrows={point.arrows}
                  label={
                    isLost
                      ? t("games.rally.reveal.youDrew")
                      : t("games.rally.reveal.theyDrew", { name: partnerName })
                  }
                />
              </>
            )}
          </View>
        </Animated.View>
        {point.gained && (
          <View testID="rally-gained" className="gap-1.5">
            <Text className="text-[13px] font-extrabold">
              {isLost
                ? t("games.rally.reveal.youKeep")
                : t("games.rally.reveal.theyKeep", { name: partnerName })}
            </Text>
            <PieceCard special={point.gained} />
          </View>
        )}
      </ScrollView>
      <Button
        testID="rally-next"
        className="h-13 sm:h-13"
        disabled={isReady || isSending}
        onPress={onNext}
      >
        <Text className="text-lg font-black">
          {isReady
            ? t("games.rally.reveal.wait", { name: partnerName })
            : t("games.rally.reveal.next")}
        </Text>
        <Icon
          as={isReady ? Check : ArrowRight}
          size={18}
          className="text-primary-foreground"
        />
      </Button>
    </>
  );
}

function Mistake({ point: { mistake, sentence } }: { point: RallyPoint }) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  if (!mistake) return null;

  const { kind, isTwin, step } = mistake;
  const nameOf = (noun: "from" | "to") => {
    if (!step) return "";
    const id = step[noun];
    return getRallyName(getRallyModifier(sentence, id) ?? id, language);
  };
  const wrong = kind === "toWhom" ? "to" : "from";
  const key =
    (kind === "who" || kind === "toWhom") && isTwin && step
      ? getRallyModifier(sentence, step[wrong])
        ? "twin"
        : "same"
      : kind === "not" && step?.stamp !== "not"
        ? "notNot"
        : kind;

  return (
    <Text
      testID="rally-mistake"
      className="text-sm font-bold leading-5 text-card-foreground"
    >
      {t(`games.rally.mistakes.${key}`, {
        name: nameOf(wrong),
        mark: kind === "toWhom" ? step?.toMark : step?.fromMark,
        from: nameOf("from"),
        to: nameOf("to"),
        action: step && t(`games.rally.actions.${step.action}`),
        count: typeof step?.stamp === "number" ? step.stamp : 1,
      })}
    </Text>
  );
}

function Drawn({ arrows, label }: { arrows: RallyArrow[]; label: string }) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  return (
    <View testID="rally-drawn" className="gap-1.5">
      <Text className="text-xs font-bold text-muted-foreground">
        {arrows.length > 0 ? label : t("games.rally.reveal.nothingDrawn")}
      </Text>
      {arrows.map(({ from, to, action, stamp }, index) => (
        <View key={index} className="flex-row items-center gap-2">
          {[PUPPET_ART[from], ACTION_ART[action], PUPPET_ART[to]].map(
            (source, place) => (
              <Image
                key={place}
                source={source}
                style={{ width: 26, height: 26 }}
                contentFit="contain"
                accessible={false}
              />
            ),
          )}
          <Text className="shrink text-[13px] font-bold leading-[18px]">
            {t("games.rally.arrow", {
              from: getRallyName(from, language),
              action: t(`games.rally.actions.${action}`),
              to: getRallyName(to, language),
              stamp: stamp === "not" ? t("games.rally.not") : `×${stamp}`,
            })}
          </Text>
        </View>
      ))}
    </View>
  );
}
