// Lucian UX/UI Prompt #052 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#052

import type {
  CityId,
  JlptLevel,
  ProfileLook,
  ShownStamps,
} from "@ie307/contracts";
import { MapPin, Pencil, RefreshCw } from "lucide-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  type PointerEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { CityStamp, toStampDate } from "@/components/stamps/city-stamp";
import { UserAvatar } from "@/components/user-avatar";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import {
  getKanaName,
  getLongest,
  getNameCard,
  getPaper,
  getSealText,
  toKanaLines,
} from "@/lib/name-card/resolve-card";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";

import { CardShine } from "./card-shine";
import { Hanko } from "./hanko";
import { PaperArt } from "./paper-art";
import { CARD_FONT_FAMILY, PAPERS } from "./papers";
import { TiltSensor } from "./tilt-sensor";

/** Everything is measured on a card that is this wide, then scaled. */
const DESIGN_WIDTH = 340;
/** Close to the 91 by 55 mm of a Japanese name card. */
const HEIGHT_RATIO = 0.605;
const MAX_TILT = 11;
const FLIP_SPRING = { damping: 17, stiffness: 120, mass: 0.9 };
const TILT_SPRING = { damping: 18, stiffness: 140 };
const EMPTY_STAMPS: ShownStamps = { count: 0, shown: [] };

export type NameCardPerson = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook | null;
  level: JlptLevel;
  city: CityId | null;
  /** ISO date; left out while the profile loads. */
  joinedAt?: string;
  stamps?: ShownStamps;
};

type NameCardProps = {
  person: NameCardPerson;
  width: number;
  /** Follows the phone and lets the frame move. Keep it off for previews. */
  isLive?: boolean;
  /** Which side to show; without it the card flips by itself. */
  side?: "front" | "back";
  onFlip?: () => void;
  /** Makes the avatar a button of its own, on the learner's own card. */
  onEditPicture?: () => void;
};

export function NameCard({
  person,
  width,
  isLive = false,
  side,
  onFlip,
  onEditPicture,
}: NameCardProps) {
  const { t } = useTranslation();
  const isStill = useReducedMotion();
  const [ownSide, setOwnSide] = useState<"front" | "back">("front");
  const shownSide = side ?? ownSide;
  const height = Math.round(width * HEIGHT_RATIO);
  const isBack = shownSide === "back";

  const turn = useSharedValue(isBack ? 1 : 0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);

  useEffect(() => {
    const target = isBack ? 1 : 0;
    turn.set(isStill ? target : withSpring(target, FLIP_SPRING));
  }, [isBack, isStill, turn]);

  // One sweep of light on opening shows that the card reacts.
  useEffect(() => {
    if (!isLive || isStill) return;
    tiltX.set(
      withDelay(
        350,
        withSequence(
          withTiming(-0.9, { duration: 260 }),
          withTiming(0.8, { duration: 620 }),
          withTiming(0, { duration: 420 }),
        ),
      ),
    );
  }, [isLive, isStill, tiltX]);

  const front = useAnimatedStyle(() => {
    const angle = turn.get() * 180;
    return {
      opacity: angle < 90 ? 1 : 0,
      transform: [
        { perspective: 900 },
        { rotateX: `${-tiltY.get() * MAX_TILT}deg` },
        { rotateY: `${angle + tiltX.get() * MAX_TILT}deg` },
      ],
    };
  });
  const back = useAnimatedStyle(() => {
    const angle = turn.get() * 180;
    return {
      opacity: angle < 90 ? 0 : 1,
      transform: [
        { perspective: 900 },
        { rotateX: `${-tiltY.get() * MAX_TILT}deg` },
        { rotateY: `${angle - 180 + tiltX.get() * MAX_TILT}deg` },
      ],
    };
  });

  function flip() {
    if (onFlip) onFlip();
    else setOwnSide(isBack ? "front" : "back");
  }

  const followsPointer = Platform.OS === "web" && isLive && !isStill;
  const pointerHandlers = followsPointer && {
    onPointerMove: ({ nativeEvent }: PointerEvent) => {
      const { offsetX, offsetY } = nativeEvent;
      tiltX.set(withSpring((offsetX / width) * 2 - 1, TILT_SPRING));
      tiltY.set(withSpring((offsetY / height) * 2 - 1, TILT_SPRING));
    },
    onPointerLeave: () => {
      tiltX.set(withSpring(0, TILT_SPRING));
      tiltY.set(withSpring(0, TILT_SPRING));
    },
  };

  const parts = { person, width, height, tilt: isLive ? tiltX : null };

  return (
    <View style={{ width, height }}>
      {isLive && !isStill && <TiltSensor x={tiltX} y={tiltY} />}
      <Face style={front} width={width}>
        <Front {...parts} canEditPicture={onEditPicture !== undefined} />
      </Face>
      <Face style={back} width={width}>
        <Back {...parts} />
      </Face>
      {/* The faces turn, so what can be pressed lies flat on top of them. */}
      <Pressable
        role="button"
        testID="name-card"
        aria-label={`${t("nameCard.of", { name: person.name })}. ${t(
          isBack ? "nameCard.flipToFront" : "nameCard.flipToBack",
        )}`}
        onPress={flip}
        style={[StyleSheet.absoluteFill, { borderRadius: width * 0.045 }]}
        className="web:outline-none web:focus-visible:ring-[3px] web:focus-visible:ring-ring/60"
        {...pointerHandlers}
      />
      {onEditPicture && !isBack && (
        <Pressable
          role="button"
          testID="my-profile-picture"
          aria-label={t("social.profile.mine.editAvatar")}
          onPress={onEditPicture}
          className="absolute rounded-full web:outline-none web:focus-visible:ring-[3px] web:focus-visible:ring-ring/60"
          style={getAvatarBox(width, height)}
        />
      )}
    </View>
  );
}

/** "Sora Takahashi (ソラ)" has its kana right above it already. */
function withoutReading(name: string) {
  return name.replace(/\s*[(（][\u3041-\u30fc]+[)）]\s*$/, "");
}

function getAvatarBox(width: number, height: number) {
  const size = Math.round(width * 0.25);
  return {
    left: width * 0.085,
    top: (height - size) / 2,
    width: size,
    height: size,
  };
}

type FaceProps = {
  style: AnimatedStyle<ViewStyle>;
  width: number;
  children: ReactNode;
};

function Face({ style, width, children }: FaceProps) {
  const borderRadius = width * 0.045;
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius,
          pointerEvents: "none",
          boxShadow: "0px 8px 18px rgba(30, 20, 60, 0.22)",
        },
        style,
      ]}
    >
      <View style={{ flex: 1, borderRadius, overflow: "hidden" }}>
        {children}
      </View>
    </Animated.View>
  );
}

type SideProps = {
  person: NameCardPerson;
  width: number;
  height: number;
  /** Null on a card that keeps still. */
  tilt: SharedValue<number> | null;
};

function usePrint({ person, width, height, tilt }: SideProps) {
  const hasFont = useCardFonts();
  const card = getNameCard(person.look);
  const paperId = getPaper(person.look);
  const paper = PAPERS[paperId];
  const u = width / DESIGN_WIDTH;
  return {
    u,
    card,
    hasFont,
    paper,
    art: (
      <>
        <PaperArt
          paper={paperId}
          pattern={card.pattern}
          cover={person.look?.cover ?? null}
          width={width}
          height={height}
          scale={u}
        />
        {/* Under the ink, or it would wash out the letters. */}
        {tilt && (
          <CardShine
            shine={paper.shine}
            tilt={tilt}
            width={width}
            height={height}
          />
        )}
      </>
    ),
  };
}

function Front(props: SideProps & { canEditPicture: boolean }) {
  const { person, width, height, tilt, canEditPicture } = props;
  const { i18n } = useTranslation();
  const { u, card, hasFont, paper, art } = usePrint(props);
  const kana = getKanaName(card, person.name);
  const lines = toKanaLines(kana);
  const kanaSize =
    Math.min(lines.length > 1 ? 25 : 30, 172 / Math.max(1, getLongest(lines))) *
    u;
  const avatar = getAvatarBox(width, height);
  const city =
    person.city &&
    getCityName(person.city, toAppLanguage(i18n.resolvedLanguage)).name;

  return (
    <>
      {art}
      <View
        style={{ position: "absolute", left: avatar.left, top: avatar.top }}
      >
        <UserAvatar
          name={person.name}
          avatarUrl={person.avatarUrl}
          look={person.look}
          size={avatar.width}
          animated={tilt !== null}
        />
        {canEditPicture && (
          <View className="absolute -bottom-1 -right-1 h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-primary">
            <Pencil size={12} color="#ffffff" />
          </View>
        )}
      </View>

      <View
        style={{
          position: "absolute",
          left: 140 * u,
          right: 18 * u,
          top: 16 * u,
          bottom: 16 * u,
          justifyContent: "center",
          gap: 5 * u,
        }}
      >
        {kana.length > 0 && (
          <View>
            {lines.map((text) => (
              <Text
                key={text}
                allowFontScaling={false}
                numberOfLines={1}
                style={{
                  fontFamily: hasFont ? CARD_FONT_FAMILY[card.font] : undefined,
                  fontSize: kanaSize,
                  lineHeight: kanaSize * 1.24,
                  color: paper.ink,
                }}
              >
                {text}
              </Text>
            ))}
          </View>
        )}
        <Print u={u} size={14.5} color={paper.ink} lines={2}>
          {withoutReading(person.name)}
        </Print>
        <View
          style={{
            width: 26 * u,
            height: 2 * u,
            borderRadius: u,
            backgroundColor: paper.sealInk,
            marginVertical: 2 * u,
          }}
        />
        <Print u={u} size={12.5} color={paper.softInk}>
          {`JLPT ${person.level}`}
        </Print>
        {city && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 3 * u,
              // Leaves the corner to the seal.
              paddingRight: 48 * u,
            }}
          >
            <MapPin size={12.5 * u} color={paper.softInk} strokeWidth={2.6} />
            <Print u={u} size={12.5} color={paper.softInk}>
              {city}
            </Print>
          </View>
        )}
      </View>

      <View style={{ position: "absolute", right: 18 * u, bottom: 15 * u }}>
        <Hanko
          text={getSealText(card, person.name)}
          shape={card.seal.shape}
          filled={card.seal.filled}
          font={card.font}
          hasFont={hasFont}
          color={paper.sealInk}
          size={42 * u}
        />
      </View>
      <FlipHint u={u} color={paper.softInk} />
    </>
  );
}

function Back(props: SideProps) {
  const { person } = props;
  const { t } = useTranslation();
  const { u, hasFont, paper, art } = usePrint(props);
  const { count, shown } = person.stamps ?? EMPTY_STAMPS;
  const joined = person.joinedAt ? toMonth(person.joinedAt) : "";
  const places = shown.length > 0 ? shown : [null, null, null];

  return (
    <>
      {art}
      <View
        style={{ flex: 1, padding: 16 * u, justifyContent: "space-between" }}
      >
        <Print u={u} size={13.5} color={paper.ink}>
          {count > 0 ? t("nameCard.cities", { count }) : t("nameCard.noStamps")}
        </Print>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            gap: 14 * u,
          }}
        >
          {places.map((stamp, index) =>
            stamp ? (
              <CityStamp
                key={stamp.city}
                city={stamp.city}
                date={toStampDate(stamp.stampedAt)}
                size={92 * u}
                isPaperDark={paper.isDark}
                hasFont={hasFont}
              />
            ) : (
              <View
                key={index}
                style={{
                  width: 84 * u,
                  height: 84 * u,
                  borderRadius: 42 * u,
                  borderWidth: 2 * u,
                  borderStyle: "dashed",
                  borderColor: paper.softInk,
                  opacity: 0.4,
                }}
              />
            ),
          )}
        </View>
        <Print u={u} size={12} color={paper.softInk}>
          {joined ? t("social.profile.joined", { date: joined }) : " "}
        </Print>
      </View>
      <FlipHint u={u} color={paper.softInk} />
    </>
  );
}

function toMonth(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

function FlipHint({ u, color }: { u: number; color: string }) {
  return (
    <View style={{ position: "absolute", right: 12 * u, top: 12 * u }}>
      <RefreshCw size={14 * u} color={color} strokeWidth={2.4} />
    </View>
  );
}

type PrintProps = {
  u: number;
  size: number;
  color: string;
  lines?: number;
  children: string;
};

/** Small print. It is part of the picture, so it ignores the text size. */
function Print({ u, size, color, lines = 1, children }: PrintProps) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines}
      style={{
        flexShrink: 1,
        fontFamily: "Nunito",
        fontWeight: "800",
        fontSize: size * u,
        lineHeight: size * 1.3 * u,
        color,
      }}
    >
      {children}
    </Text>
  );
}
