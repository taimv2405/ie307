import {
  judgeWhisper,
  type MaryHaunting,
  type MaryPlaceId,
  MAX_WHISPER_BYTES,
  MAX_WHISPER_MS,
  type WhisperVerdict,
} from "@ie307/contracts";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { useMarkMicrophone } from "@/lib/voice/microphone";
import { stopVoice } from "@/lib/voice/voice-player";

import { devLog } from "./dev-log";
import { joinHeard } from "./join-heard";
import type { WhisperTake } from "./mary-api";
import { deleteAudio, getAudioSize } from "./save-call-audio";
import { loadSpeechModule } from "./speech-module";

export type WhisperProblem =
  | "denied"
  | "blocked"
  | "unavailable"
  | "notHeard"
  | "failed"
  | Exclude<WhisperVerdict, "fits">;

type WhisperState =
  | { phase: "idle"; problem: WhisperProblem | null; heard: string }
  | { phase: "starting" }
  | { phase: "listening"; heard: string; volume: number }
  | { phase: "ready"; take: WhisperTake; heard: string };

const SAMPLES_PER_SECOND = 16_000;
const BYTES_PER_MS = (SAMPLES_PER_SECOND * 2) / 1_000;
const HEADER_BYTES = 44;
const MAX_LISTEN_MS = MAX_WHISPER_MS - 500;
const AFTER_FIT_MS = 700;
const MAX_ALTERNATIVES = 5;
const QUIET_VOLUME = -2;
const LOUD_VOLUME = 10;
const IDLE: WhisperState = { phase: "idle", problem: null, heard: "" };

export async function canWhisper(): Promise<boolean> {
  const speech = await loadSpeechModule();
  return Boolean(
    speech?.isRecognitionAvailable() && speech.supportsRecording(),
  );
}

export function useWhisper(placeId: MaryPlaceId, haunting: MaryHaunting) {
  const [state, setState] = useState<WhisperState>(IDLE);
  const [failures, setFailures] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const takeRef = useRef<string | null>(null);
  useMarkMicrophone(state.phase === "starting" || state.phase === "listening");

  function dropTake() {
    if (takeRef.current) deleteAudio(takeRef.current);
    takeRef.current = null;
  }

  useEffect(
    () => () => {
      cancelRef.current?.();
      if (takeRef.current) deleteAudio(takeRef.current);
    },
    [],
  );

  async function start() {
    if (cancelRef.current) return;
    let isCancelled = false;
    cancelRef.current = () => {
      isCancelled = true;
      cancelRef.current = null;
    };
    dropTake();
    stopVoice();
    setState({ phase: "starting" });

    const speech = await loadSpeechModule();
    const isAvailable =
      speech?.isRecognitionAvailable() && speech.supportsRecording();
    const permission =
      speech && isAvailable && !isCancelled
        ? await speech.requestPermissionsAsync().catch(() => null)
        : null;
    if (isCancelled) return;
    if (!speech || !permission?.granted) {
      cancelRef.current = null;
      const problem = !isAvailable
        ? "unavailable"
        : permission?.canAskAgain
          ? "denied"
          : "blocked";
      devLog("whisper", "refused", { problem });
      setState({ phase: "idle", problem, heard: "" });
      return;
    }

    const segments: string[][] = [];
    let interim: string[] = [];
    let uri: string | null = null;
    let isStopping = false;
    let hasFailed = false;
    let fitTimer: ReturnType<typeof setTimeout> | undefined;

    const getHeard = () => joinHeard([...segments, interim]);

    function stop() {
      if (isStopping) return;
      isStopping = true;
      devLog("whisper", "stop", { heard: getHeard()[0] });
      speech!.stop();
    }

    function cleanUp() {
      clearTimeout(limit);
      clearTimeout(fitTimer);
      appState.remove();
      for (const subscription of subscriptions) subscription.remove();
      stopRef.current = null;
      cancelRef.current = null;
    }

    function finish() {
      cleanUp();
      const heard = getHeard();
      const size = uri ? getAudioSize(uri) : 0;
      const durationMs = Math.round((size - HEADER_BYTES) / BYTES_PER_MS);
      const verdict =
        heard.length > 0 ? judgeWhisper(heard, placeId, haunting) : null;
      devLog("whisper", "end", {
        verdict,
        heard,
        uri,
        size,
        durationMs,
        hasFailed,
      });

      if (
        verdict === "fits" &&
        uri &&
        size > HEADER_BYTES &&
        size <= MAX_WHISPER_BYTES
      ) {
        takeRef.current = uri;
        setState({
          phase: "ready",
          take: { uri, durationMs, heard },
          heard: heard[0],
        });
        return;
      }
      if (uri) deleteAudio(uri);
      setFailures((count) => count + 1);
      setState({
        phase: "idle",
        problem:
          verdict === null
            ? hasFailed
              ? "failed"
              : "notHeard"
            : verdict === "fits"
              ? "failed"
              : verdict,
        heard: heard[0] ?? "",
      });
    }

    const subscriptions = [
      speech.addListener("audioend", (event) => {
        uri = event.uri;
      }),
      speech.addListener("volumechange", ({ value }) => {
        const volume = (value - QUIET_VOLUME) / (LOUD_VOLUME - QUIET_VOLUME);
        setState((now) =>
          now.phase === "listening"
            ? { ...now, volume: Math.min(1, Math.max(0, volume)) }
            : now,
        );
      }),
      speech.addListener("result", ({ isFinal, results }) => {
        const said = results
          .map(({ transcript }) => transcript.trim())
          .filter(Boolean);
        devLog("whisper", "result", { isFinal, said });
        if (said.length === 0) return;
        if (isFinal) segments.push(said);
        interim = isFinal ? [] : said;
        const heard = getHeard();
        setState((now) =>
          now.phase === "listening" ? { ...now, heard: heard[0] ?? "" } : now,
        );
        if (judgeWhisper(heard, placeId, haunting) === "fits") {
          clearTimeout(fitTimer);
          fitTimer = setTimeout(stop, AFTER_FIT_MS);
        }
      }),
      speech.addListener("error", ({ error, message }) => {
        devLog("whisper", "error", { error, message });
        if (error !== "no-speech" && error !== "speech-timeout") {
          hasFailed = true;
        }
      }),
      speech.addListener("end", finish),
    ];
    const limit = setTimeout(stop, MAX_LISTEN_MS);
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "background") cancelRef.current?.();
    });

    stopRef.current = stop;
    cancelRef.current = () => {
      devLog("whisper", "cancel");
      cleanUp();
      speech.abort();
      setState(IDLE);
    };
    setState({ phase: "listening", heard: "", volume: 0 });
    devLog("whisper", "start", { placeId, haunting });
    try {
      speech.start({
        lang: "ja-JP",
        interimResults: true,
        maxAlternatives: MAX_ALTERNATIVES,
        continuous: true,
        contextualStrings: [haunting === "ghost" ? "メリー" : "タマ"],
        recordingOptions: {
          persist: true,
          outputFileName: `mary-${Date.now()}.wav`,
          outputSampleRate: SAMPLES_PER_SECOND,
          outputEncoding: "pcmFormatInt16",
        },
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
      });
    } catch (error) {
      devLog("whisper", "could not start", { error: String(error) });
      cleanUp();
      setState({ phase: "idle", problem: "failed", heard: "" });
    }
  }

  return {
    state,
    failures,
    start: () => void start(),
    stop: () => stopRef.current?.(),
    cancel: () => cancelRef.current?.(),
    reset: () => {
      dropTake();
      setState(IDLE);
    },
  };
}
