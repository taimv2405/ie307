import { isRunningInExpoGo } from "expo";
import { useEffect, useRef, useState } from "react";

type Library = typeof import("expo-speech-recognition");

export type SpeechProblem = "denied" | "unavailable" | "notHeard";

const MAX_ALTERNATIVES = 5;

let library: Promise<Library["ExpoSpeechRecognitionModule"] | null> | null =
  null;

/**
 * Loaded on demand: importing it throws in an app that was built before it was
 * added. Expo Go does not have it.
 */
export function loadModule() {
  if (isRunningInExpoGo()) return Promise.resolve(null);
  library ??= import("expo-speech-recognition").then(
    ({ ExpoSpeechRecognitionModule }) => ExpoSpeechRecognitionModule,
    () => null,
  );
  return library;
}

/** Listens for one Japanese word and reports everything it may have been. */
export function useJapaneseSpeech(
  onHeard: (candidates: string[]) => void,
  onProblem: (problem: SpeechProblem) => void,
) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const heardRef = useRef<string[]>([]);

  useEffect(() => () => stopRef.current?.(), []);

  async function start() {
    if (stopRef.current) return;
    let isCancelled = false;
    stopRef.current = () => {
      isCancelled = true;
    };

    const speech = await loadModule();
    const isAvailable = speech?.isRecognitionAvailable() ?? false;
    const permission =
      speech && isAvailable && !isCancelled
        ? await speech.requestPermissionsAsync().catch(() => null)
        : null;
    if (isCancelled || !speech || !permission?.granted) {
      stopRef.current = null;
      if (!isCancelled) onProblem(isAvailable ? "denied" : "unavailable");
      return;
    }

    let isDone = false;
    const subscriptions = [
      speech.addListener("result", ({ isFinal, results }) => {
        const heard = results
          .map((result) => result.transcript.trim())
          .filter(Boolean);
        if (heard.length > 0) heardRef.current = [...new Set(heard)];
        setTranscript(heard[0] ?? "");
        if (isFinal && heard.length > 0 && !isDone) {
          isDone = true;
          onHeard(heardRef.current);
          speech.stop();
        }
      }),
      speech.addListener("error", ({ error }) => {
        if (isDone || error === "aborted") return;
        isDone = true;
        onProblem(
          error === "no-speech" || error === "speech-timeout"
            ? "notHeard"
            : error === "not-allowed"
              ? "denied"
              : "unavailable",
        );
      }),
      speech.addListener("end", () => {
        if (!isDone) onProblem("notHeard");
        finish();
      }),
    ];
    function finish() {
      isDone = true;
      for (const subscription of subscriptions) subscription.remove();
      stopRef.current = null;
      setIsListening(false);
      setTranscript("");
    }

    stopRef.current = () => {
      finish();
      speech.abort();
    };
    heardRef.current = [];
    setIsListening(true);
    try {
      speech.start({
        lang: "ja-JP",
        interimResults: true,
        maxAlternatives: MAX_ALTERNATIVES,
        iosTaskHint: "confirmation",
      });
    } catch {
      finish();
      onProblem("unavailable");
    }
  }

  return {
    isListening,
    transcript,
    start: () => void start(),
    /** Takes what has been heard so far. */
    finish: () => {
      const heard = heardRef.current;
      stopRef.current?.();
      if (heard.length > 0) onHeard(heard);
    },
    cancel: () => stopRef.current?.(),
  };
}
