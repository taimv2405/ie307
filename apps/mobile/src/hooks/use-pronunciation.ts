import type { LearningLanguage } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";

import { showErrorToast } from "@/components/toast";
import { useLearningLanguage } from "@/lib/learning/learning-language";
import { useLearningPreferences } from "@/lib/learning/preferences";

export const SPEECH_LOCALES: Record<LearningLanguage, string> = Platform.select(
  {
    // expo-speech on Android rejects "en-US" and falls back to the device language.
    android: { en: "en", ja: "ja" },
    default: { en: "en-US", ja: "ja-JP" },
  },
);
const VOICES_TIMEOUT_MS = 1000;

/** Without its own voice, a device reads Japanese with a Vietnamese one. */
async function hasVoice(language: LearningLanguage) {
  const voices = await Promise.race([
    Speech.getAvailableVoicesAsync(),
    // On the web the list never comes when the browser has no voices.
    new Promise<[]>((resolve) => {
      setTimeout(() => resolve([]), VOICES_TIMEOUT_MS);
    }),
  ]);
  return voices.some((voice) =>
    voice.language.toLowerCase().startsWith(language),
  );
}

let latestRequest = 0;

/** Reads a word or sentence of the current learning language aloud. */
export function usePronunciation() {
  const { t } = useTranslation();
  const language = useLearningLanguage();
  const { ttsSpeed } = useLearningPreferences();

  useEffect(
    () => () => {
      latestRequest += 1;
      void Speech.stop();
    },
    [],
  );

  return async (text: string) => {
    latestRequest += 1;
    const request = latestRequest;

    function fail() {
      // Stopping one text to read the next also reports an error on the web.
      if (request === latestRequest) {
        showErrorToast(
          t("speech.noVoice.title", {
            language: t(`learningLanguage.${language}`),
          }),
          t("speech.noVoice.body"),
        );
      }
    }

    await Speech.stop();
    if (!(await hasVoice(language))) {
      fail();
      return;
    }
    if (request === latestRequest) {
      Speech.speak(text, {
        language: SPEECH_LOCALES[language],
        rate: ttsSpeed,
        onError: fail,
      });
    }
  };
}
