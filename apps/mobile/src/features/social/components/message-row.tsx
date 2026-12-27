// Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078

import {
  type ChatImage,
  type ChatMessage,
  type ChatPartner,
  hasJapanese,
} from "@ie307/contracts";
import { CheckCheck, Reply } from "lucide-react-native";
import { memo, type RefObject, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  type GestureResponderEvent,
  Platform,
  Pressable,
  View,
  type ViewInstance,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import {
  findCharacter,
  type TapPoint,
} from "@/components/word-lookup/find-character";
import { toAppLanguage } from "@/lib/i18n";
import { formatTime } from "@/lib/i18n/format-date";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { previewMessage } from "@/lib/social/preview-message";
import { loadVoice } from "@/lib/social/social-api";
import { cn } from "@/lib/utils";
import { toggleVoice } from "@/lib/voice/voice-player";

import type { Anchor } from "./anchored-popover";
import { GifPicture, Sticker } from "./message-media";
import type { TimelineItem, TimelineMessage } from "../chat/build-timeline";
import { isJumboEmoji } from "../emoji/emoji";
import { DrawnText, NOT_DRAWN } from "../lookup/drawn-text";
import { fitPhoto, PhotoPicture } from "../photos/photo-picture";
import { VoiceBubble } from "../voice/voice-bubble";

const REPLY_AT = 52;
const MAX_PULL = 76;
const SNAP_BACK = { damping: 18, stiffness: 240 };

const riseFromComposer = {
  from: { opacity: 0, transform: [{ translateY: 46 }, { scale: 0.6 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const arrive = {
  from: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.9 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

/** Shared by all rows, so they take the message they are about. */
export type MessageHandlers = {
  onReply: (message: ChatMessage) => void;
  onOpenActions: (message: ChatMessage, anchor: Anchor) => void;
  onOpenPhoto: (message: TimelineMessage, anchor: Anchor) => void;
  /** A word of the text was tapped, at this character. */
  onLookUp: (text: string, at: number) => void;
  onToggleReaction: (message: ChatMessage, emoji: string) => void;
  onOpenProfile: () => void;
};

type MessageRowProps = {
  item: TimelineItem;
  isMine: boolean;
  partner: ChatPartner;
  /** The message this one answers, when it is still loaded. */
  repliedTo: ChatMessage | null;
  /** Messages that were already there should not move. */
  isNew: boolean;
  canReply: boolean;
  handlers: MessageHandlers;
  /** Only for messages that could not be sent. */
  onRetry?: (key: string) => void;
};

/** Drawn again only when something about this message changed. */
export const MessageRow = memo(function MessageRow({
  item: { message, isTurnStart, isTurnEnd },
  isMine,
  partner,
  repliedTo,
  isNew,
  canReply,
  handlers,
  onRetry,
}: MessageRowProps) {
  const {
    onReply,
    onOpenActions,
    onOpenPhoto,
    onLookUp,
    onToggleReaction,
    onOpenProfile,
  } = handlers;
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const bubbleRef = useRef<ViewInstance>(null);
  const contentRef = useRef(NOT_DRAWN);
  const correctionRef = useRef(NOT_DRAWN);
  const pull = useSharedValue(0);

  const reply = () => onReply(message);
  const retry = () => onRetry?.(message.key);

  const swipe = usePanGesture({
    enabled: canReply,
    // Only a clear pull to the right counts, so the list still scrolls.
    activeOffsetX: 16,
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      "worklet";
      pull.set(Math.min(MAX_PULL, Math.max(0, event.translationX * 0.7)));
    },
    onDeactivate: () => {
      "worklet";
      if (pull.get() >= REPLY_AT) {
        scheduleOnRN(reply);
      }
    },
    onFinalize: () => {
      "worklet";
      pull.set(withSpring(0, SNAP_BACK));
    },
  });

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pull.get() }],
  }));
  const replyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pull.get(), [8, REPLY_AT], [0, 1], "clamp"),
    transform: [
      { scale: interpolate(pull.get(), [8, REPLY_AT], [0.5, 1], "clamp") },
    ],
  }));

  function openActions() {
    if (message.status === "failed") {
      retry();
      return;
    }
    if (message.id < 0) {
      return;
    }
    bubbleRef.current?.measureInWindow((x, y, width, height) =>
      onOpenActions(message, { x, y, width, height }),
    );
  }

  function openPhoto(image: ChatImage) {
    const size = fitPhoto(image);
    // A quote can be above the photo, and wider.
    bubbleRef.current?.measureInWindow((x, y, width, height) =>
      onOpenPhoto(message, {
        x: isMine ? x + width - size.width : x,
        y: y + height - size.height,
        ...size,
      }),
    );
  }

  const { correction } = message;
  const content = message.kind === "text" ? message.content : "";
  const canLookUp =
    message.status !== "failed" && hasJapanese(`${correction ?? ""}${content}`);

  async function lookUpAt(point: TapPoint) {
    const texts = [
      { text: correction, drawnRef: correctionRef },
      { text: content, drawnRef: contentRef },
    ];
    for (const { text, drawnRef } of texts) {
      const at = await findCharacter(drawnRef.current, point);
      if (at !== null && text && hasJapanese(text)) {
        onLookUp(text, at);
        return;
      }
    }
    openActions();
  }

  function press({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) {
    const { image, voice, localUri } = message;
    if (canLookUp) {
      void lookUpAt({ pageX, pageY });
      return;
    }
    if (message.status === "failed" || (!image && !voice)) {
      openActions();
      return;
    }
    if (image) {
      openPhoto(image);
      return;
    }
    void toggleVoice(message.key, () =>
      localUri
        ? Promise.resolve(localUri)
        : loadVoice(message.roomId, message.id),
    );
  }

  const time = formatTime(
    new Date(message.createdAt),
    toAppLanguage(i18n.resolvedLanguage),
  );
  const failed = message.status === "failed";

  return (
    <Animated.View
      style={{
        marginTop: isTurnStart ? 14 : 3,
        transformOrigin: isMine ? "right bottom" : "left bottom",
        animationName: isNew ? (isMine ? riseFromComposer : arrive) : undefined,
        animationDuration: ms(isMine ? 420 : 460),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
    >
      <GestureDetector gesture={swipe} touchAction="pan-y" userSelect="auto">
        <View className="justify-center">
          <Animated.View
            style={[{ position: "absolute", left: 4 }, replyStyle]}
          >
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-container">
              <Icon as={Reply} size={16} className="text-primary" />
            </View>
          </Animated.View>

          <Animated.View style={bubbleStyle}>
            <View
              className={cn(
                "flex-row items-end gap-2",
                isMine ? "justify-end" : "justify-start",
              )}
            >
              {!isMine && (
                <View className="w-8">
                  {isTurnEnd && (
                    <Pressable
                      role="button"
                      hitSlop={6}
                      aria-label={t("social.profile.viewPartner", {
                        name: partner.name,
                      })}
                      onPress={onOpenProfile}
                      className="active:opacity-75"
                    >
                      <UserAvatar
                        name={partner.name}
                        avatarUrl={partner.avatarUrl}
                        look={partner.look}
                        size={32}
                      />
                    </Pressable>
                  )}
                </View>
              )}

              <View
                className={cn(
                  "max-w-[78%]",
                  isMine ? "items-end" : "items-start",
                )}
              >
                <Pressable
                  ref={bubbleRef}
                  role="button"
                  testID={`message-${message.id}`}
                  aria-label={
                    message.voice
                      ? t("social.chat.voice.play", {
                          seconds: Math.round(message.voice.durationMs / 1000),
                        })
                      : message.image
                        ? t("social.chat.photo.open")
                        : `${previewMessage(message, t)}. ${t(canLookUp ? "social.lookup.hint" : "social.chat.actions")}`
                  }
                  delayLongPress={280}
                  onPress={press}
                  onLongPress={openActions}
                  accessibilityActions={[
                    { name: "longpress", label: t("social.chat.actions") },
                  ]}
                  onAccessibilityAction={openActions}
                  className={cn(
                    "active:opacity-80",
                    Platform.select({
                      web: "rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    }),
                    message.status === "sending" && "opacity-70",
                  )}
                >
                  <MessageBody
                    message={message}
                    isMine={isMine}
                    isTurnEnd={isTurnEnd}
                    contentRef={contentRef}
                    correctionRef={correctionRef}
                    quoteName={
                      repliedTo &&
                      (repliedTo.senderId === partner.id
                        ? partner.name
                        : t("social.chat.you"))
                    }
                    repliedTo={repliedTo}
                  />
                </Pressable>

                <ReactionChips
                  message={message}
                  partnerId={partner.id}
                  isMine={isMine}
                  onToggle={(emoji) => onToggleReaction(message, emoji)}
                />
              </View>
            </View>
          </Animated.View>
        </View>
      </GestureDetector>

      {(isTurnEnd || message.status) && (
        <Pressable
          disabled={!failed}
          onPress={retry}
          className={cn(
            "mt-1 flex-row items-center gap-1.5 px-1",
            isMine ? "justify-end" : "pl-11",
          )}
        >
          <Text
            className={cn(
              "text-[11px] font-semibold text-muted-foreground",
              failed && "font-bold text-destructive",
            )}
          >
            {message.status
              ? failed
                ? t("social.chat.status.failed")
                : `${time} · ${t(`social.chat.status.${message.status}`)}`
              : time}
          </Text>
          {message.status === "seen" && (
            <Icon as={CheckCheck} size={13} className="text-primary" />
          )}
        </Pressable>
      )}
    </Animated.View>
  );
});

type MessageBodyProps = {
  message: TimelineMessage;
  isMine: boolean;
  isTurnEnd: boolean;
  repliedTo: ChatMessage | null;
  quoteName: string | null;
  contentRef: RefObject<typeof NOT_DRAWN>;
  correctionRef: RefObject<typeof NOT_DRAWN>;
};

function MessageBody({
  message,
  isMine,
  isTurnEnd,
  repliedTo,
  quoteName,
  contentRef,
  correctionRef,
}: MessageBodyProps) {
  const { t } = useTranslation();
  const { kind, content, mediaId, voice, image, correction } = message;

  const quote = repliedTo && (
    <Quote
      name={quoteName ?? ""}
      text={previewMessage(repliedTo, t)}
      onPrimary={isMine && (kind === "text" || kind === "voice")}
    />
  );

  if (image || ((kind === "sticker" || kind === "gif") && mediaId)) {
    return (
      <View className={cn("gap-1.5", isMine ? "items-end" : "items-start")}>
        {quote}
        {image ? (
          <PhotoPicture message={message} image={image} />
        ) : kind === "sticker" ? (
          <Sticker stickerId={mediaId ?? ""} emoji={content} />
        ) : (
          <GifPicture gifId={mediaId ?? ""} />
        )}
      </View>
    );
  }

  if (kind === "text" && !correction && !repliedTo && isJumboEmoji(content)) {
    return (
      <Text className="px-1 text-5xl leading-[60px]" allowFontScaling={false}>
        {content}
      </Text>
    );
  }

  return (
    <View
      className={cn(
        "gap-2 rounded-[20px] px-3.5 py-2.5",
        isMine ? "bg-primary" : "border border-outline bg-card",
        isTurnEnd && (isMine ? "rounded-br-[6px]" : "rounded-bl-[6px]"),
      )}
    >
      {quote}
      {correction && (
        <View className="gap-0.5 rounded-xl bg-success-container px-2.5 py-2">
          <Text className="text-[11px] font-extrabold text-success">
            {t("social.chat.correctionTag")}
          </Text>
          <DrawnText
            drawnRef={correctionRef}
            className="text-sm font-bold leading-5 text-success"
          >
            {correction}
          </DrawnText>
        </View>
      )}
      {voice ? (
        <VoiceBubble playKey={message.key} voice={voice} isMine={isMine} />
      ) : (
        <DrawnText
          drawnRef={contentRef}
          className={cn(
            "text-[15px] font-semibold leading-6",
            isMine ? "text-primary-foreground" : "text-card-foreground",
          )}
        >
          {content}
        </DrawnText>
      )}
    </View>
  );
}

type QuoteProps = { name: string; text: string; onPrimary: boolean };

function Quote({ name, text, onPrimary }: QuoteProps) {
  return (
    <View
      className={cn(
        "rounded-xl border-l-[3px] px-2.5 py-1.5",
        onPrimary
          ? "border-primary-foreground bg-primary-foreground/15"
          : "border-primary bg-muted",
      )}
    >
      <Text
        numberOfLines={1}
        className={cn(
          "text-[11px] font-extrabold",
          onPrimary ? "text-primary-foreground" : "text-primary",
        )}
      >
        {name}
      </Text>
      <Text
        numberOfLines={2}
        className={cn(
          "text-xs font-medium leading-[18px]",
          onPrimary ? "text-primary-foreground" : "text-muted-foreground",
        )}
      >
        {text}
      </Text>
    </View>
  );
}

const chipPop = {
  "0%": { transform: [{ scale: 0.4 }] },
  "60%": { transform: [{ scale: 1.15 }] },
  "100%": { transform: [{ scale: 1 }] },
};

type ReactionChipsProps = {
  message: ChatMessage;
  partnerId: number;
  isMine: boolean;
  onToggle: (emoji: string) => void;
};

function ReactionChips({
  message: { reactions },
  partnerId,
  isMine,
  onToggle,
}: ReactionChipsProps) {
  const ms = useMotionMs();
  if (reactions.length === 0) {
    return null;
  }

  const emojis = [...new Set(reactions.map(({ emoji }) => emoji))];
  return (
    <View className={cn("-mt-2 flex-row gap-1", isMine ? "pr-2" : "pl-2")}>
      {emojis.map((emoji) => {
        const senders = reactions.filter((item) => item.emoji === emoji);
        const mine = senders.some(({ userId }) => userId !== partnerId);
        return (
          <Animated.View
            key={emoji}
            style={{
              animationName: chipPop,
              animationDuration: ms(500),
              animationTimingFunction: LUCIAN_SPRING,
            }}
          >
            <Pressable
              role="button"
              testID={`reaction-${emoji}`}
              aria-pressed={mine}
              hitSlop={8}
              onPress={() => onToggle(emoji)}
              className={cn(
                "h-7 flex-row items-center gap-1 rounded-full border-2 bg-card px-2 active:opacity-70",
                mine ? "border-primary" : "border-outline",
              )}
            >
              <Text className="text-sm leading-5" allowFontScaling={false}>
                {emoji}
              </Text>
              {senders.length > 1 && (
                <Text className="text-[11px] font-extrabold text-primary">
                  {senders.length}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
