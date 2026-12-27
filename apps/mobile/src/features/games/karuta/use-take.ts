import {
  type KarutaPair,
  type KarutaVerdict,
  MAX_KARUTA_TAKE_MS,
  toHiragana,
} from "@ie307/contracts";
import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { ApiError } from "@/lib/api";
import { checkKarutaTake, uploadKarutaTake } from "@/lib/games/karuta-api";
import { logger } from "@/lib/logger";

import { deleteTake } from "./take-file";
import { loadModule } from "../shiritori/use-japanese-speech";

export type TakeProblem =
  | "denied"
  | "unavailable"
  | "notHeard"
  | "failed"
  | Exclude<KarutaVerdict, "fits">;

export type TakeState =
  | { phase: "idle"; problem: TakeProblem | null }
  | { phase: "starting" }
  | { phase: "listening"; heard: string; volume: number }
  | { phase: "checking" };

const IDLE: TakeState = { phase: "idle", problem: null };
const MAX_LISTEN_MS = MAX_KARUTA_TAKE_MS - 1_000;
const AFTER_FIT_MS = 450;
const WRITE_TIMEOUT_MS = 3_000;
const MAX_ALTERNATIVES = 5;
const MAX_HEARD = 8;
const QUIET_VOLUME = -2;
const LOUD_VOLUME = 10;
const NOISE = /[\s。、．，.,!?！？]/g;

function soundsLike(
  heard: string,
  { noun, nounReading, particle }: KarutaPair,
) {
  const clean = toHiragana(heard.replace(NOISE, ""));
  return [noun, nounReading].some(
    (word) => clean === toHiragana(word) + particle,
  );
}

type SpeechModule = NonNullable<Awaited<ReturnType<typeof loadModule>>>;

function deleteWhenWritten(speech: SpeechModule, uri: string | null) {
  if (uri) {
    deleteTake(uri);
    return;
  }
  const subscription = speech.addListener("audioend", (event) => {
    clearTimeout(timer);
    subscription.remove();
    if (event.uri) deleteTake(event.uri);
  });
  const timer = setTimeout(() => subscription.remove(), WRITE_TIMEOUT_MS);
}

export async function canRecordTakes(): Promise<boolean> {
  const speech = await loadModule();
  return Boolean(
    speech?.isRecognitionAvailable() && speech.supportsRecording(),
  );
}

export function useTake(
  roomId: string,
  pair: KarutaPair,
  onSaved: (pairId: string) => void,
) {
  const [state, setState] = useState<TakeState>(IDLE);
  const stopRef = useRef<(() => void) | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  async function start() {
    if (cancelRef.current) return;
    let isCancelled = false;
    cancelRef.current = () => {
      isCancelled = true;
      cancelRef.current = null;
    };
    setState({ phase: "starting" });
    await Speech.stop();

    const speech = await loadModule();
    const isAvailable =
      speech?.isRecognitionAvailable() && speech.supportsRecording();
    const permission =
      speech && isAvailable && !isCancelled
        ? await speech.requestPermissionsAsync().catch(() => null)
        : null;
    if (isCancelled) return;
    if (!speech || !permission?.granted) {
      cancelRef.current = null;
      setState({
        phase: "idle",
        problem: isAvailable ? "denied" : "unavailable",
      });
      return;
    }

    let heard: string[] = [];
    let uri: string | null = null;
    let isStopping = false;
    let fitTimer: ReturnType<typeof setTimeout> | undefined;

    function stop() {
      if (isStopping) return;
      isStopping = true;
      speech!.stop();
    }

    function cleanUp() {
      clearTimeout(limit);
      clearTimeout(fitTimer);
      appState.remove();
      for (const subscription of subscriptions) subscription.remove();
      stopRef.current = null;
    }

    async function finish() {
      cleanUp();
      cancelRef.current = () => {
        isCancelled = true;
        cancelRef.current = null;
      };
      setState({ phase: "checking" });
      const request = { pairId: pair.id, heard };
      let problem: TakeProblem | null = "failed";
      try {
        if (heard.length === 0) {
          problem = "notHeard";
        } else {
          let { verdict } = await checkKarutaTake(roomId, request);
          if (verdict === "fits" && uri) {
            ({ verdict } = await uploadKarutaTake(roomId, request, uri));
            if (verdict === "fits") onSaved(pair.id);
          } else if (verdict === "fits") {
            throw new Error("There is no recording");
          }
          problem = verdict === "fits" ? null : verdict;
        }
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 409)) {
          logger.error("could not send a karuta recording", error);
        }
      }
      if (uri) deleteTake(uri);
      if (isCancelled) return;
      cancelRef.current = null;
      setState({ phase: "idle", problem });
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
      speech.addListener("result", ({ results }) => {
        const said = results
          .map(({ transcript }) => transcript.trim().slice(0, 60))
          .filter(Boolean);
        if (said.length === 0) return;
        heard = [...new Set(said)].slice(0, MAX_HEARD);
        setState((now) =>
          now.phase === "listening" ? { ...now, heard: heard[0] } : now,
        );
        if (soundsLike(heard[0], pair)) {
          clearTimeout(fitTimer);
          fitTimer = setTimeout(stop, AFTER_FIT_MS);
        }
      }),
      speech.addListener("error", () => undefined),
      speech.addListener("end", () => void finish()),
    ];
    const limit = setTimeout(stop, MAX_LISTEN_MS);
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "background") cancelRef.current?.();
    });

    stopRef.current = stop;
    cancelRef.current = () => {
      isCancelled = true;
      cancelRef.current = null;
      cleanUp();
      deleteWhenWritten(speech, uri);
      speech.abort();
      setState(IDLE);
    };
    setState({ phase: "listening", heard: "", volume: 0 });
    try {
      speech.start({
        lang: "ja-JP",
        interimResults: true,
        maxAlternatives: MAX_ALTERNATIVES,
        contextualStrings: [pair.noun + pair.particle],
        recordingOptions: {
          persist: true,
          outputFileName: `karuta-${Date.now()}.wav`,
          outputSampleRate: 16_000,
          outputEncoding: "pcmFormatInt16",
        },
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
      });
    } catch (error) {
      logger.error("could not listen to a karuta phrase", error);
      cleanUp();
      cancelRef.current = null;
      setState({ phase: "idle", problem: "failed" });
    }
  }

  return {
    state,
    start: () => void start(),
    stop: () => stopRef.current?.(),
    cancel: () => cancelRef.current?.(),
  };
}
