// Lucian UX/UI Prompt #457 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#457

import { Mic, Send, Square } from "lucide-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { stopVoice } from "@/lib/voice/voice-player";

import { isJapanese, readTypedWord } from "./read-typed-word";
import { useJapaneseSpeech } from "./use-japanese-speech";

const breathe = {
  "0%": { transform: [{ scale: 1 }], opacity: 0.45 },
  "100%": { transform: [{ scale: 1.7 }], opacity: 0 },
};

type WordInputProps = {
  isMyTurn: boolean;
  isBusy: boolean;
  onSay: (candidates: string[]) => void;
};

/** Say the word, or write it in Japanese or latin letters. */
export function WordInput({ isMyTurn, isBusy, onSay }: WordInputProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [text, setText] = useState("");
  const speech = useJapaneseSpeech(onSay, (problem) =>
    showErrorToast(t(`games.shiritori.speech.${problem}`)),
  );

  const cancelSpeech = useEffectEvent(speech.cancel);
  useEffect(() => {
    if (!isMyTurn) cancelSpeech();
  }, [isMyTurn]);

  const word = readTypedWord(text);
  const canSend = isMyTurn && !isBusy && isJapanese(word);
  const isRomaji = word !== text.trim();

  function send() {
    if (!canSend) return;
    onSay([word]);
    setText("");
  }

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center gap-2">
        <View>
          {speech.isListening && !reducedMotion && (
            <Animated.View
              style={{
                position: "absolute",
                inset: 0,
                animationName: breathe,
                animationDuration: 1100,
                animationIterationCount: "infinite",
                animationTimingFunction: "ease-out",
              }}
            >
              <View className="flex-1 rounded-full bg-destructive" />
            </Animated.View>
          )}
          <Pressable
            role="button"
            testID="shiritori-speak"
            aria-label={t(
              speech.isListening
                ? "games.shiritori.stopListening"
                : "games.shiritori.speak",
            )}
            disabled={!isMyTurn || isBusy}
            onPress={() => {
              if (speech.isListening) {
                speech.finish();
              } else {
                stopVoice();
                speech.start();
              }
            }}
            className={cn(
              "h-13 w-13 items-center justify-center rounded-full active:opacity-80",
              speech.isListening ? "bg-destructive" : "bg-primary",
              !isMyTurn && "opacity-40",
            )}
          >
            <Icon
              as={speech.isListening ? Square : Mic}
              size={speech.isListening ? 18 : 24}
              className="text-white"
            />
          </Pressable>
        </View>

        <View className="h-13 min-w-0 flex-1 flex-row items-center rounded-3xl bg-muted pl-4 pr-1">
          {speech.isListening ? (
            <Text
              testID="shiritori-transcript"
              numberOfLines={1}
              className="flex-1 text-base font-bold"
            >
              {speech.transcript || t("games.shiritori.listening")}
            </Text>
          ) : (
            <TextInput
              testID="shiritori-input"
              value={text}
              editable={isMyTurn}
              onChangeText={setText}
              onSubmitEditing={send}
              submitBehavior="submit"
              returnKeyType="send"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
              placeholder={t("games.shiritori.type")}
              aria-label={t("games.shiritori.type")}
              placeholderTextColor="#7A879A"
              className={cn(
                "h-full min-w-0 flex-1 font-sans text-base font-bold text-foreground",
                Platform.select({ web: "outline-none" }),
              )}
            />
          )}
          <Pressable
            role="button"
            testID="shiritori-send"
            aria-label={t("games.shiritori.send")}
            disabled={!canSend}
            onPress={send}
            className={cn(
              "h-11 w-11 items-center justify-center rounded-full",
              canSend && "bg-primary active:opacity-80",
            )}
          >
            {isBusy ? (
              <ActivityIndicator size="small" />
            ) : (
              <Icon
                as={Send}
                size={18}
                className={
                  canSend ? "text-primary-foreground" : "text-muted-foreground"
                }
              />
            )}
          </Pressable>
        </View>
      </View>
      {isRomaji && text.trim().length > 0 && !speech.isListening && (
        <Text
          testID="shiritori-reading"
          className="pl-[76px] text-[13px] font-extrabold text-primary"
        >
          {word}
        </Text>
      )}
    </View>
  );
}
