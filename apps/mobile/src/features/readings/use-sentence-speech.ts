import type { Sentence } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";

import { useLearningPreferences } from "@/lib/learning/preferences";
import { logger } from "@/lib/logger";

const SPEECH_LANGUAGE = "ja-JP";

type Session = {
  startIndex: number;
};

export function useSentenceSpeech(sentences: Sentence[]) {
  const { ttsSpeed } = useLearningPreferences();
  const [session, setSession] = useState<Session | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (session === null) {
      return;
    }

    let isCurrent = true;
    const lastIndex = sentences.length - 1;
    sentences.slice(session.startIndex).forEach((sentence, offset) => {
      const index = session.startIndex + offset;
      Speech.speak(sentence.text, {
        language: SPEECH_LANGUAGE,
        rate: ttsSpeed,
        onStart: () => {
          if (isCurrent) {
            setCurrentIndex(index);
          }
        },
        onDone: () => {
          if (isCurrent && index === lastIndex) {
            setSession(null);
            setCurrentIndex(0);
          }
        },
        onError: (error) => {
          logger.error("reading speech: failed to speak sentence", error);
          if (isCurrent) {
            setSession(null);
          }
        },
      });
    });

    return () => {
      isCurrent = false;
      void Speech.stop();
    };
  }, [session, sentences, ttsSpeed]);

  return {
    isPlaying: session !== null,
    play: () => {
      if (currentIndex < sentences.length) {
        setSession({ startIndex: currentIndex });
      }
    },
    stop: () => setSession(null),
  };
}
