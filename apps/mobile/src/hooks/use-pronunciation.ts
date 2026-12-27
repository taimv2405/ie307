import type { LearningLanguage } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";

import { showErrorToast } from "@/components/toast";
import { useLearningLanguage } from "@/lib/learning/learning-language";

export const LOCALES: Record<LearningLanguage, string> = Platform.select({
  // expo-speech on Android can reject a code with a region and fall back to the
  // device language.
  android: { ja: "ja" },
  default: { ja: "ja-JP" },
});
const VOICES_TIMEOUT_MS = 1000;

/** Without its own voice, a device reads Japanese with a Vietnamese one. */
export async function hasVoice(language: LearningLanguage) {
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

/** Stops what is being read, or still waits for the voices to be known. */
export function stopPronunciation() {
  latestRequest += 1;
  return Speech.stop();
}

type PronunciationEvents = {
  onStart?: () => void;
  /** Also after it was stopped, or when it could not be read at all. */
  onEnd?: () => void;
};

/** Reads a word or sentence of the current learning language aloud. */
export function usePronunciation() {
  const { t } = useTranslation();
  const language = useLearningLanguage();

  return async (text: string, { onStart, onEnd }: PronunciationEvents = {}) => {
    const stopped = stopPronunciation();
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
      onEnd?.();
    }

    await stopped;
    if (!(await hasVoice(language))) {
      fail();
    } else if (request === latestRequest) {
      Speech.speak(text, {
        language: LOCALES[language],
        onStart,
        onDone: onEnd,
        onStopped: onEnd,
        onError: fail,
      });
    } else {
      onEnd?.();
    }
  };
}
