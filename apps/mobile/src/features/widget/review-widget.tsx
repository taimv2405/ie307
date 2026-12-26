"use no memo";

import { REVIEW_RATINGS, type ReviewRating } from "@ie307/contracts";
import { processColor } from "react-native";
import {
  type ColorProp,
  FlexWidget,
  ImageWidget,
  SvgWidget,
  TextWidget,
  type TextWidgetStyle,
  type WidgetRepresentation,
} from "react-native-android-widget";

import i18n from "@/lib/i18n";
import type { LearningCard } from "@/lib/learning/types";
import {
  type ColorSchemeName as Scheme,
  type ThemeColors,
  THEMES,
} from "@/lib/theme";
import { useAppThemeStore } from "@/lib/theme/app-theme";
import { useColorSchemeStore } from "@/lib/theme/color-scheme";

import { shortenSentence } from "./shorten-sentence";
import type { WidgetAnswer } from "./widget-review";
import type { WidgetState } from "./widget-state";

type ThemeColor = Exclude<keyof ThemeColors, "radius">;
type CardState = Extract<WidgetState, { status: "card" }>;
type MessageState = Exclude<WidgetState, { status: "card" }>;

const FLAME = require("../../../assets/images/illustrations/fire.png");
const PARTY = require("../../../assets/images/illustrations/party-popper.png");
const WHALE = require("../../../assets/images/illustrations/spouting-whale.png");

const REGULAR = "Nunito_400Regular";
const BOLD = "Nunito_700Bold";
const EXTRA_BOLD = "Nunito_800ExtraBold";

const FRONT_FONT_SIZE = 24;
const BACK_FONT_SIZE = 19;
const MAX_SENTENCE_LENGTH = 150;
const EDGE_OPACITY = 0.3;

const RATING_COLORS: Record<
  ReviewRating,
  { background: ThemeColor; foreground: ThemeColor }
> = {
  forgot: { background: "destructiveContainer", foreground: "destructive" },
  hard: { background: "warmContainer", foreground: "warm" },
  good: { background: "successContainer", foreground: "success" },
};

function toChannels(scheme: Scheme, name: ThemeColor) {
  const { theme } = useAppThemeStore.getState();
  const argb = Number(processColor(THEMES[theme][scheme][name])) >>> 0;
  return [(argb >> 16) & 255, (argb >> 8) & 255, argb & 255];
}

function toHex(channels: number[]): `#${string}` {
  return `#${channels
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

function getColor(scheme: Scheme, name: ThemeColor) {
  return toHex(toChannels(scheme, name));
}

function mixColors(scheme: Scheme, over: ThemeColor, under: ThemeColor) {
  const top = toChannels(scheme, over);
  return toHex(
    toChannels(scheme, under).map(
      (channel, index) => channel + (top[index] - channel) * EDGE_OPACITY,
    ),
  );
}

function ReviewWidget({
  state,
  scheme,
}: {
  state: WidgetState;
  scheme: Scheme;
}) {
  const isCard = state.status === "card";

  return (
    <FlexWidget
      {...(!isCard && { clickAction: "OPEN_APP" })}
      accessibilityLabel={
        isCard
          ? i18n.t("widget.due", { count: state.dueCount })
          : getMessage(state)
      }
      style={{
        width: "match_parent",
        height: "match_parent",
        padding: 14,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: getColor(scheme, "outline"),
        backgroundColor: getColor(scheme, "card"),
      }}
    >
      {isCard ? (
        <CardView state={state} scheme={scheme} />
      ) : (
        <MessageView state={state} scheme={scheme} />
      )}
    </FlexWidget>
  );
}

function getMessage({ status }: MessageState) {
  return {
    closed: i18n.t("widget.openApp"),
    empty: i18n.t("review.empty.body"),
    done: i18n.t("today.review.done"),
  }[status];
}

function MessageView({
  state,
  scheme,
}: {
  state: MessageState;
  scheme: Scheme;
}) {
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        alignItems: "center",
        justifyContent: "center",
        flexGap: 8,
      }}
    >
      <ImageWidget
        image={state.status === "done" ? PARTY : WHALE}
        imageWidth={96}
        imageHeight={96}
      />
      {state.status === "done" && state.streakDays > 0 && (
        <Label
          text={i18n.t("today.streak.title", { count: state.streakDays })}
          style={{
            fontSize: 20,
            fontFamily: EXTRA_BOLD,
            color: getColor(scheme, "primary"),
          }}
        />
      )}
      <Label
        text={getMessage(state)}
        maxLines={3}
        style={{
          fontSize: 15,
          fontFamily: BOLD,
          textAlign: "center",
          color: getColor(scheme, "cardForeground"),
        }}
      />
    </FlexWidget>
  );
}

function CardView({ state, scheme }: { state: CardState; scheme: Scheme }) {
  const { card, revealed } = state;
  const sentence = shortenSentence(
    card.context.text,
    card.context.spans,
    MAX_SENTENCE_LENGTH,
  );

  return (
    <FlexWidget style={{ width: "match_parent", height: "match_parent" }}>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{
          uri: `ie307://review?card=${encodeURIComponent(card.id)}`,
        }}
        accessibilityLabel={sentence.text}
        style={{ width: "match_parent", flex: 1 }}
      >
        <Header state={state} scheme={scheme} />
        <TextWidget
          text={sentence.text}
          highlight={{
            spans: sentence.spans,
            color: getColor(scheme, "wordUnknown"),
            fontFamily: EXTRA_BOLD,
          }}
          style={{
            width: "match_parent",
            height: "match_parent",
            marginTop: 6,
            marginBottom: 10,
            fontSize: revealed ? BACK_FONT_SIZE : FRONT_FONT_SIZE,
            fontFamily: BOLD,
            adjustsFontSizeToFit: true,
            color: getColor(scheme, "cardForeground"),
          }}
        />
      </FlexWidget>
      {revealed && <Answer card={card} scheme={scheme} />}
      {revealed ? (
        <FlexWidget
          style={{ width: "match_parent", flexDirection: "row", flexGap: 8 }}
        >
          {REVIEW_RATINGS.map((rating) => {
            const { background, foreground } = RATING_COLORS[rating];
            return (
              <AnswerButton
                key={rating}
                card={card}
                answer={rating}
                label={i18n.t(`review.ratings.${rating}`)}
                fontSize={14}
                sideEdge={2}
                edge={mixColors(scheme, foreground, background)}
                background={getColor(scheme, background)}
                foreground={getColor(scheme, foreground)}
              />
            );
          })}
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: "match_parent", flexDirection: "row" }}>
          <AnswerButton
            card={card}
            answer="reveal"
            label={i18n.t("review.reveal")}
            fontSize={16}
            sideEdge={0}
            edge={getColor(scheme, "primaryEdge")}
            background={getColor(scheme, "primary")}
            foreground={getColor(scheme, "primaryForeground")}
          />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

function Header({
  state: { dueCount, streakDays },
  scheme,
}: {
  state: CardState;
  scheme: Scheme;
}) {
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Label
        text={i18n.t("widget.due", { count: dueCount })}
        style={{
          fontFamily: BOLD,
          color: getColor(scheme, "mutedForeground"),
        }}
      />
      {streakDays > 0 && (
        <FlexWidget
          style={{ flexDirection: "row", alignItems: "center", flexGap: 3 }}
        >
          <ImageWidget image={FLAME} imageWidth={18} imageHeight={18} />
          <Label
            text={i18n.t("widget.streak", { count: streakDays })}
            style={{ fontFamily: BOLD, color: getColor(scheme, "primary") }}
          />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

function Answer({ card, scheme }: { card: LearningCard; scheme: Scheme }) {
  const icon = getColor(scheme, "primaryContainerForeground");

  return (
    <FlexWidget
      style={{
        width: "match_parent",
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
        flexGap: 8,
      }}
    >
      <FlexWidget
        accessibilityLabel={`${card.headword}. ${card.translation}`}
        style={{ flex: 1, width: 0 }}
      >
        <Label
          text={card.headword}
          style={{
            fontSize: 16,
            fontFamily: EXTRA_BOLD,
            color: getColor(scheme, "cardForeground"),
          }}
        />
        {card.pronunciation && (
          <Label
            text={card.pronunciation}
            style={{
              fontSize: 13,
              fontFamily: REGULAR,
              color: getColor(scheme, "mutedForeground"),
            }}
          />
        )}
        <Label
          text={card.translation}
          maxLines={2}
          style={{
            fontSize: 16,
            fontFamily: EXTRA_BOLD,
            color: getColor(scheme, "primary"),
          }}
        />
      </FlexWidget>
      <FlexWidget
        clickAction="pronounce"
        clickActionData={{ cardId: card.id }}
        accessibilityLabel={i18n.t("review.play")}
        style={{
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 24,
          backgroundColor: getColor(scheme, "primaryContainer"),
        }}
      >
        <SvgWidget
          svg={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${icon}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/></svg>`}
          style={{ width: 24, height: 24 }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

type AnswerButtonProps = {
  card: LearningCard;
  answer: WidgetAnswer;
  label: string;
  fontSize: number;
  sideEdge: number;
  edge: ColorProp;
  background: ColorProp;
  foreground: ColorProp;
};

function AnswerButton({
  card,
  answer,
  label,
  fontSize,
  sideEdge,
  edge,
  background,
  foreground,
}: AnswerButtonProps) {
  return (
    <FlexWidget
      clickAction={answer}
      clickActionData={{ cardId: card.id }}
      accessibilityLabel={label}
      style={{
        flex: 1,
        width: 0,
        height: 50,
        padding: sideEdge,
        paddingBottom: 4,
        borderRadius: 16,
        backgroundColor: edge,
      }}
    >
      <FlexWidget
        style={{
          width: "match_parent",
          height: "match_parent",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16 - sideEdge,
          backgroundColor: background,
        }}
      >
        <Label
          text={label}
          style={{ fontSize, fontFamily: EXTRA_BOLD, color: foreground }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

function Label({
  text,
  maxLines = 1,
  style,
}: {
  text: string;
  maxLines?: number;
  style: TextWidgetStyle;
}) {
  return (
    <TextWidget
      text={text}
      maxLines={maxLines}
      truncate="END"
      style={{ fontSize: 14, ...style }}
    />
  );
}

export function renderReviewWidget(state: WidgetState): WidgetRepresentation {
  const render = (scheme: Scheme) => (
    <ReviewWidget state={state} scheme={scheme} />
  );
  const { preference } = useColorSchemeStore.getState();
  return preference === "system"
    ? { light: render("light"), dark: render("dark") }
    : render(preference);
}
