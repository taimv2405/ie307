import type { Sentence } from "@ie307/contracts";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";

import { logger } from "@/lib/logger";

const SPEECH_LANGUAGE = "en-US";

type Playback = {
  index: number;
  isPlaying: boolean;
};

const IDLE: Playback = { index: 0, isPlaying: false };

export function useSentenceSpeech(sentences: Sentence[]) {
  const [playback, setPlayback] = useState<Playback>(IDLE);

  useEffect(() => {
    if (!playback.isPlaying) {
      return;
    }
    const sentence = sentences[playback.index];
    if (sentence === undefined) {
      return;
    }

    let isCurrent = true;
    Speech.speak(sentence.text, {
      language: SPEECH_LANGUAGE,
      onDone: () => {
        if (isCurrent) {
          const next = playback.index + 1;
          setPlayback(
            next < sentences.length ? { index: next, isPlaying: true } : IDLE,
          );
        }
      },
      onError: (error) => {
        logger.error("reading speech: failed to speak sentence", error);
        if (isCurrent) {
          setPlayback({ index: playback.index, isPlaying: false });
        }
      },
    });

    return () => {
      isCurrent = false;
      void Speech.stop();
    };
  }, [playback, sentences]);

  return {
    isPlaying: playback.isPlaying && playback.index < sentences.length,
    play: () => setPlayback((current) => ({ ...current, isPlaying: true })),
    stop: () => setPlayback((current) => ({ ...current, isPlaying: false })),
  };
}
