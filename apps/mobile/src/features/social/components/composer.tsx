// Lucian UX/UI Prompts #078, #005 and #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078

import type { ChatMessage, SendChatMessageRequest } from "@ie307/contracts";
import { useFocusEffect } from "expo-router";
import { Keyboard as KeyboardIcon, Send, Smile, X } from "lucide-react-native";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  type TextInputInstance,
  type TextInputKeyPressEvent,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePressed } from "@/hooks/use-pressed";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { previewMessage } from "@/lib/social/preview-message";
import { sendSocialTyping } from "@/lib/social/social-ws";
import { cn } from "@/lib/utils";

import { PhotoButton } from "../photos/photo-button";
import { PhotoStrip } from "../photos/photo-strip";
import type { PickedPhoto } from "../photos/picked-photo";
import { RecordingBar } from "../voice/recording-bar";
import { useVoiceRecorder, type VoiceTake } from "../voice/use-voice-recorder";
import { VoiceButton } from "../voice/voice-button";
import { MediaTray } from "./tray/media-tray";

const MAX_MESSAGE_LENGTH = 1000;
const STOPPED_TYPING_MS = 2500;
const MAX_PHOTOS = 6;
/** Sent along with a correction when the learner adds no words of their own. */
const DEFAULT_CORRECTION_NOTE = "こう言うともっと自然ですよ！";

const QUICK_REPLIES = [
  "こんにちは！",
  "よろしくお願いします！",
  "なるほど！",
  "ありがとうございます！",
] as const;

/** The plane leaves to the top right and the next one comes from below. */
const takeOff = {
  "0%": { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }] },
  "45%": { opacity: 0, transform: [{ translateX: 20 }, { translateY: -20 }] },
  "46%": { opacity: 0, transform: [{ translateX: -14 }, { translateY: 14 }] },
  "100%": { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }] },
};

export type ComposerTarget = {
  message: ChatMessage;
  mode: "reply" | "correct";
};

type ComposerProps = {
  roomId: string;
  target: ComposerTarget | null;
  /** The sender of the message being answered. */
  targetName: string;
  onClearTarget: () => void;
  onSend: (body: SendChatMessageRequest) => void;
  onSendVoice: (voice: VoiceTake & { replyToMessageId: number | null }) => void;
  onSendPhoto: (
    photo: PickedPhoto & { replyToMessageId: number | null },
  ) => void;
};

export function Composer({
  roomId,
  target,
  targetName,
  onClearTarget,
  onSend,
  onSendVoice,
  onSendPhoto,
}: ComposerProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { pressed, pressHandlers } = usePressed();
  const inputRef = useRef<TextInputInstance>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [draft, setDraft] = useState("");
  const [trayOpen, setTrayOpen] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [correction, setCorrection] = useState("");
  const [isHeld, setIsHeld] = useState(false);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const recorder = useVoiceRecorder((problem) =>
    showErrorToast(t(`social.chat.voice.problems.${problem}`)),
  );
  const isRecording =
    recorder.phase === "recording" || recorder.phase === "full";

  const correcting = target?.mode === "correct" ? target.message : null;
  // Photos wait while the learner corrects a sentence.
  const photosToSend = correcting ? [] : photos;
  const canSend =
    draft.trim().length > 0 ||
    photosToSend.length > 0 ||
    (correcting !== null &&
      correction.trim().length > 0 &&
      correction.trim() !== correcting.content);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      sendSocialTyping(roomId, false);
    };
  }, [roomId]);

  useFocusEffect(
    useCallback(() => {
      if (!trayOpen || Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          setTrayOpen(false);
          return true;
        },
      );
      return () => subscription.remove();
    }, [trayOpen]),
  );

  function changeDraft(text: string) {
    setDraft(text);
    sendSocialTyping(roomId, text.trim().length > 0);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(
      () => sendSocialTyping(roomId, false),
      STOPPED_TYPING_MS,
    );
  }

  function send(body: SendChatMessageRequest) {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    sendSocialTyping(roomId, false);
    onSend({ replyToMessageId: target?.message.id ?? null, ...body });
    setSentCount((count) => count + 1);
    onClearTarget();
  }

  function sendDraft() {
    if (!canSend) {
      return;
    }
    photosToSend.forEach((photo, index) =>
      onSendPhoto({
        ...photo,
        replyToMessageId: index === 0 ? (target?.message.id ?? null) : null,
      }),
    );
    // Words are a message of their own, so the partner can correct them.
    if (correcting || draft.trim()) {
      send({
        content: draft.trim() || DEFAULT_CORRECTION_NOTE,
        correction: correcting ? correction.trim() || null : null,
        ...(photosToSend.length > 0 && { replyToMessageId: null }),
      });
    }
    if (photosToSend.length > 0) {
      setPhotos([]);
      setSentCount((count) => count + 1);
      onClearTarget();
    }
    setDraft("");
    setCorrection("");
  }

  function record(held: boolean) {
    Keyboard.dismiss();
    setTrayOpen(false);
    setIsHeld(held);
    void recorder.start();
  }

  async function sendRecording() {
    const take = await recorder.finish();
    if (!take) {
      return;
    }
    onSendVoice({ ...take, replyToMessageId: target?.message.id ?? null });
    onClearTarget();
  }

  function addPhotos(picked: PickedPhoto[]) {
    setPhotos((current) => [...current, ...picked].slice(0, MAX_PHOTOS));
    setTrayOpen(false);
    // Enter sends them right away.
    if (Platform.OS === "web") inputRef.current?.focus();
  }

  function toggleTray() {
    if (trayOpen) {
      setTrayOpen(false);
      inputRef.current?.focus();
    } else {
      Keyboard.dismiss();
      setTrayOpen(true);
    }
  }

  function handleKeyPress(event: TextInputKeyPressEvent) {
    if (Platform.OS !== "web") {
      return;
    }
    // Enter also confirms a word while writing Japanese; that must not send.
    const key = event.nativeEvent as unknown as KeyboardEvent;
    if (key.key === "Enter" && !key.shiftKey && !key.isComposing) {
      event.preventDefault();
      sendDraft();
    }
  }

  const showQuickReplies =
    draft.length === 0 &&
    photos.length === 0 &&
    !target &&
    !trayOpen &&
    !isRecording;

  return (
    <View className="border-t border-border bg-card px-3 pb-3 pt-2">
      {target && (
        <TargetBar
          title={
            correcting
              ? t("social.chat.correctingLabel")
              : t("social.chat.replyingTo", { name: targetName })
          }
          onClose={() => {
            setCorrection("");
            onClearTarget();
          }}
        >
          {correcting ? (
            <CorrectionField
              key={correcting.id}
              original={correcting.content}
              onChange={setCorrection}
            />
          ) : (
            <Text
              numberOfLines={1}
              className="text-[13px] text-muted-foreground"
            >
              {previewMessage(target.message, t)}
            </Text>
          )}
        </TargetBar>
      )}

      {photosToSend.length > 0 && (
        <PhotoStrip
          photos={photosToSend}
          onRemove={({ uri }) =>
            setPhotos((current) => current.filter((photo) => photo.uri !== uri))
          }
        />
      )}

      {showQuickReplies && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-2 pb-2"
          className="grow-0"
        >
          {QUICK_REPLIES.map((phrase) => (
            <Pressable
              key={phrase}
              role="button"
              onPress={() => changeDraft(phrase)}
              className="h-9 items-center justify-center rounded-full bg-muted px-3.5 active:opacity-75"
            >
              <Text className="text-[13px] font-bold">{phrase}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <View className="flex-row items-end gap-2">
        {isRecording && (
          <RecordingBar
            durationMs={recorder.durationMs}
            levels={recorder.levels}
            isHeld={isHeld}
            isFull={recorder.phase === "full"}
            onDiscard={() => void recorder.cancel()}
          />
        )}
        <View
          className={cn(
            "min-h-12 flex-1 flex-row items-end rounded-3xl bg-muted pl-1",
            isRecording && "hidden",
          )}
        >
          <Pressable
            role="button"
            testID="chat-tray-toggle"
            aria-label={t("social.chat.tray.toggle")}
            aria-expanded={trayOpen}
            onPress={toggleTray}
            className="h-12 w-11 items-center justify-center active:opacity-60"
          >
            <Icon
              as={trayOpen ? KeyboardIcon : Smile}
              size={23}
              className={trayOpen ? "text-primary" : "text-muted-foreground"}
            />
          </Pressable>
          <TextInput
            ref={inputRef}
            testID="chat-input"
            value={draft}
            multiline
            maxLength={MAX_MESSAGE_LENGTH}
            onChangeText={changeDraft}
            onKeyPress={handleKeyPress}
            onFocus={() => setTrayOpen(false)}
            placeholder={t("social.chat.inputPlaceholder")}
            aria-label={t("social.chat.inputPlaceholder")}
            placeholderTextColor="#7A879A"
            className={cn(
              "max-h-32 min-w-0 flex-1 py-3 pr-1 font-sans text-[15px] font-semibold leading-6 text-foreground",
              // Grows with the text; phones do this without help.
              Platform.select({
                web: "outline-none [field-sizing:content]",
              }),
            )}
          />
          {correcting ? (
            <View className="w-3" />
          ) : (
            <PhotoButton
              limit={MAX_PHOTOS - photos.length}
              onPick={addPhotos}
            />
          )}
        </View>

        {!canSend && !correcting ? (
          <VoiceButton
            isRecording={isRecording}
            isHeld={isHeld}
            onStart={record}
            onSend={() => void sendRecording()}
            onCancel={() => void recorder.cancel()}
          />
        ) : (
          <Pressable
            role="button"
            testID="chat-send-button"
            aria-label={t("social.chat.send")}
            disabled={!canSend}
            onPress={sendDraft}
            {...pressHandlers}
          >
            <Animated.View
              style={{
                transform: [{ scale: pressed ? 0.88 : 1 }],
                transitionProperty: "transform",
                transitionDuration: ms(300),
                transitionTimingFunction: LUCIAN_SPRING,
              }}
            >
              <View
                className={cn(
                  "h-12 w-12 items-center justify-center overflow-hidden rounded-full",
                  canSend ? "bg-primary" : "bg-muted",
                )}
              >
                <Animated.View
                  key={sentCount}
                  style={{
                    animationName: sentCount > 0 ? takeOff : undefined,
                    animationDuration: ms(520),
                    animationTimingFunction: LUCIAN_EASE,
                  }}
                >
                  <Icon
                    as={Send}
                    size={20}
                    className={
                      canSend
                        ? "text-primary-foreground"
                        : "text-muted-foreground"
                    }
                  />
                </Animated.View>
              </View>
            </Animated.View>
          </Pressable>
        )}
      </View>

      {trayOpen && (
        <View className="pt-2.5">
          <MediaTray
            onInsertText={(text) => changeDraft(draft + text)}
            onSendSticker={({ emoji, stickerId }) =>
              send({ kind: "sticker", content: emoji, mediaId: stickerId })
            }
            onSendGif={({ id }) =>
              send({ kind: "gif", content: "GIF", mediaId: id })
            }
          />
        </View>
      )}
    </View>
  );
}

type TargetBarProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

function TargetBar({ title, onClose, children }: TargetBarProps) {
  const { t } = useTranslation();

  return (
    <View
      testID="composer-target"
      className="mb-2 flex-row items-start gap-2 rounded-2xl border-l-[3px] border-primary bg-muted py-2 pl-3 pr-1.5"
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} className="text-xs font-extrabold text-primary">
          {title}
        </Text>
        {children}
      </View>
      <Pressable
        role="button"
        aria-label={t("social.chat.cancelReply")}
        hitSlop={8}
        onPress={onClose}
        className="h-8 w-8 items-center justify-center rounded-full active:opacity-60"
      >
        <Icon as={X} size={16} className="text-muted-foreground" />
      </Pressable>
    </View>
  );
}

type CorrectionFieldProps = {
  original: string;
  onChange: (text: string) => void;
};

function CorrectionField({ original, onChange }: CorrectionFieldProps) {
  const { t } = useTranslation();

  return (
    <TextInput
      testID="chat-correction-input"
      defaultValue={original}
      onChangeText={onChange}
      multiline
      autoFocus
      maxLength={500}
      placeholder={t("social.chat.correctionPlaceholder")}
      aria-label={t("social.chat.correctionPlaceholder")}
      placeholderTextColor="#7A879A"
      className={cn(
        "mt-1 max-h-24 rounded-xl bg-card px-3 py-2 font-sans text-sm font-bold leading-5 text-foreground",
        Platform.select({ web: "outline-none [field-sizing:content]" }),
      )}
    />
  );
}
