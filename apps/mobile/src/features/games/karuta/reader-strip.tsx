import type { ChatPartner, KarutaPair, KarutaState } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { toAppLanguage } from "@/lib/i18n";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

import { BrushText } from "./brush-text";
import { formatSeconds } from "./format-seconds";
import { Hush, VoiceWave } from "./hush";
import { useKarutaColors } from "./karuta-colors";
import { toShortName } from "./short-name";

const FEW_TURNS = 6;
const MAX_SCALE = 1.35;
const appear = {
  from: { opacity: 0, transform: [{ scaleX: 0.92 }] },
  to: { opacity: 1, transform: [{ scaleX: 1 }] },
};

type ReaderStripProps = {
  state: KarutaState;
  myUserId: number;
  partner: ChatPartner;
  looked: KarutaPair | null;
  isSounding: boolean;
  isClip: boolean;
  writtenText: string | null;
  hasTouched: boolean;
  hasPassed: boolean;
  isNear: boolean;
};

export function ReaderStrip(props: ReaderStripProps) {
  const ms = useMotionMs();
  const colors = useKarutaColors();
  const { state } = props;
  return (
    <View
      testID="karuta-strip"
      accessibilityLiveRegion="polite"
      className="flex-1 justify-center border-y-[5px]"
      style={{ backgroundColor: colors.strip, borderColor: colors.border }}
    >
      <Animated.View
        key={`${state.phase}-${state.turn}-${props.looked?.id ?? ""}`}
        className="flex-1 justify-center px-4"
        style={{
          borderColor: colors.gold,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          animationName: ms(1) > 0 ? appear : undefined,
          animationDuration: ms(260),
          animationTimingFunction: LUCIAN_EASE,
          animationFillMode: "both",
        }}
      >
        <StripContent {...props} />
      </Animated.View>
    </View>
  );
}

function StripContent({
  state,
  myUserId,
  partner,
  looked,
  isSounding,
  isClip,
  writtenText,
  hasTouched,
  hasPassed,
  isNear,
}: ReaderStripProps) {
  const { t } = useTranslation();
  const colors = useKarutaColors();
  const { phase, outcome, sending, turnsLeft } = state;
  const name = toShortName(partner.name);

  if (looked) return <PairLine pair={looked} />;
  if (phase === "memorize" || phase === "shuffle") {
    const key = phase === "memorize" ? "look" : "half";
    return (
      <Notice
        title={t(`games.karuta.${key}.title`)}
        body={t(`games.karuta.${key}.body`)}
      />
    );
  }
  if (phase === "calm") {
    return (
      <View className="flex-row items-center justify-center gap-5">
        <Hush />
        <Text
          testID="karuta-calm"
          maxFontSizeMultiplier={MAX_SCALE}
          className="shrink text-[17px] font-extrabold"
          style={{ color: colors.panelInk }}
        >
          {turnsLeft < FEW_TURNS
            ? t("games.karuta.calmLast", { count: turnsLeft + 1 })
            : t("games.karuta.calm")}
        </Text>
      </View>
    );
  }
  if (phase === "listen") {
    if (writtenText !== null) {
      return (
        <View testID="karuta-written" className="items-center">
          <Text
            maxFontSizeMultiplier={MAX_SCALE}
            className="text-center text-[21px] font-extrabold leading-8"
            style={{ color: colors.panelInk }}
          >
            {writtenText || " "}
          </Text>
          {(hasTouched || hasPassed || isNear) && (
            <Hint
              text={t(
                hasPassed
                  ? "games.karuta.listen.passed"
                  : hasTouched
                    ? "games.karuta.listen.touched"
                    : "games.karuta.listen.near",
              )}
            />
          )}
        </View>
      );
    }
    return (
      <View className="flex-row items-center justify-center gap-4">
        {isClip && (
          <UserAvatar
            name={name}
            avatarUrl={partner.avatarUrl}
            look={partner.look}
            size={48}
          />
        )}
        <View className="shrink items-center gap-1.5">
          <VoiceWave isOn={isSounding && !hasTouched} />
          <Hint
            text={
              hasTouched
                ? t("games.karuta.listen.touched")
                : hasPassed
                  ? t("games.karuta.listen.passed")
                  : isNear
                    ? t("games.karuta.listen.near")
                    : !isSounding
                      ? t("games.karuta.listen.loading")
                      : isClip
                        ? t("games.karuta.listen.rival", { name })
                        : t("games.karuta.listen.machine")
            }
          />
        </View>
      </View>
    );
  }
  if (phase === "send" && sending) {
    const isMine = sending.playerId === myUserId;
    return (
      <Notice
        title={
          isMine
            ? t("games.karuta.send.mine", { name, count: sending.count })
            : t("games.karuta.send.theirs", { name })
        }
        body={isMine ? t("games.karuta.send.tip") : null}
      />
    );
  }
  if (outcome) {
    return <OutcomeLines outcome={outcome} myUserId={myUserId} name={name} />;
  }
  return null;
}

function Hint({ text }: { text: string }) {
  const colors = useKarutaColors();
  return (
    <Text
      testID="karuta-hint"
      maxFontSizeMultiplier={MAX_SCALE}
      className="text-center text-[14px] font-bold"
      style={{ color: colors.panelSoft }}
    >
      {text}
    </Text>
  );
}

function Notice({ title, body }: { title: string; body: string | null }) {
  const colors = useKarutaColors();
  return (
    <View className="items-center gap-1">
      <Text
        testID="karuta-notice"
        maxFontSizeMultiplier={MAX_SCALE}
        className="text-center text-[18px] font-extrabold leading-6"
        style={{ color: colors.panelInk }}
      >
        {title}
      </Text>
      {body && (
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          className="text-center text-[14px] font-semibold leading-[19px]"
          style={{ color: colors.panelSoft }}
        >
          {body}
        </Text>
      )}
    </View>
  );
}

function PairLine({ pair }: { pair: KarutaPair }) {
  const { i18n } = useTranslation();
  const colors = useKarutaColors();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { noun, nounReading, particle, verb, verbReading } = pair;
  return (
    <View testID="karuta-pair" className="items-center">
      <View className="flex-row items-baseline">
        <BrushText text={noun} size={27} color={colors.panelInk} />
        <BrushText text={particle} size={27} color={colors.crimson} />
        <View className="w-2" />
        <BrushText text={verb} size={27} color={colors.panelInk} />
      </View>
      <Text
        maxFontSizeMultiplier={MAX_SCALE}
        numberOfLines={1}
        className="text-[13px] font-bold"
        style={{ color: colors.panelSoft }}
      >
        {`${nounReading}${particle} ${verbReading}`}
      </Text>
      <Text
        maxFontSizeMultiplier={MAX_SCALE}
        numberOfLines={1}
        className="text-[15px] font-extrabold"
        style={{ color: colors.panelInk }}
      >
        {pair[language]}
      </Text>
    </View>
  );
}

type OutcomeLinesProps = {
  outcome: NonNullable<KarutaState["outcome"]>;
  myUserId: number;
  name: string;
};

function useHeadline({ outcome, myUserId, name }: OutcomeLinesProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { takenById, aheadMs, wonAtHome, touches, faultIds, cardId } = outcome;
  const { situation } = outcome;
  const toText = (time: number) => formatSeconds(time, language);

  if (takenById !== null) {
    const isMine = takenById === myUserId;
    const side = isMine ? "mine" : "theirs";
    const time = touches.find(({ playerId }) => playerId === takenById)?.timeMs;
    if (wonAtHome) {
      return {
        text: t(`games.karuta.result.${side}Home`, { name }),
        mood: isMine ? "good" : "plain",
      } as const;
    }
    if (faultIds.includes(myUserId)) {
      return { text: t("games.karuta.result.wrong"), mood: "bad" } as const;
    }
    return {
      text:
        aheadMs === null && situation
          ? t(`games.karuta.result.${side}Only`, { name })
          : aheadMs === null
            ? t(`games.karuta.result.${side}`, {
                name,
                seconds: toText(time ?? 0),
              })
            : t(`games.karuta.result.${side}Ahead`, {
                name,
                seconds: toText(aheadMs),
              }),
      mood: isMine ? "good" : "plain",
    } as const;
  }
  if (faultIds.length === 2) {
    return { text: t("games.karuta.result.bothWrong"), mood: "bad" } as const;
  }
  if (faultIds.includes(myUserId)) {
    const isEarly = touches.some(
      (touch) => touch.playerId === myUserId && touch.isEarly,
    );
    return {
      text: t(`games.karuta.result.${isEarly ? "early" : "wrong"}`),
      mood: "bad",
    } as const;
  }
  if (faultIds.length === 1) {
    return {
      text: t("games.karuta.result.theirWrong", { name }),
      mood: "good",
    } as const;
  }
  return {
    text: t(`games.karuta.result.${cardId === null ? "empty" : "nobody"}`),
    mood: "plain",
  } as const;
}

function OutcomeLines(props: OutcomeLinesProps) {
  const { i18n } = useTranslation();
  const colors = useKarutaColors();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { text, mood } = useHeadline(props);
  const { pair, situation } = props.outcome;
  const tint = {
    good: colors.good,
    bad: colors.crimson,
    plain: colors.panelInk,
  }[mood];

  return (
    <View className="gap-0.5">
      <Text
        testID="karuta-outcome"
        maxFontSizeMultiplier={MAX_SCALE}
        numberOfLines={1}
        adjustsFontSizeToFit
        className="text-center text-[19px] font-black leading-7"
        style={{ color: tint }}
      >
        {text}
      </Text>
      {situation ? (
        <View className="items-center">
          <Text
            maxFontSizeMultiplier={MAX_SCALE}
            numberOfLines={2}
            className="text-center text-[15px] font-bold leading-[21px]"
            style={{ color: colors.panelInk }}
          >
            {situation.text}
          </Text>
          <Text
            maxFontSizeMultiplier={MAX_SCALE}
            numberOfLines={2}
            className="text-center text-[13px] font-semibold leading-[17px]"
            style={{ color: colors.panelSoft }}
          >
            {situation[language]}
          </Text>
        </View>
      ) : (
        <PairLine pair={pair} />
      )}
    </View>
  );
}
