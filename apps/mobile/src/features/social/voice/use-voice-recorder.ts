import { MAX_VOICE_MS } from "@ie307/contracts";
import {
  AudioModule,
  type RecordingOptions,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { toBars, toLevel } from "@/lib/voice/levels";
import { useMarkMicrophone } from "@/lib/voice/microphone";
import { stopVoice } from "@/lib/voice/voice-player";

const MEASURE_MS = 80;
/** Anything shorter is a slip of the finger. */
const MIN_VOICE_MS = 700;
const SHOWN_LEVELS = 48;
const BIT_RATE = 48_000;

/** iPhones cannot play WebM, so browsers that can record MP4 should. */
function getWebMimeType() {
  if (Platform.OS !== "web" || typeof MediaRecorder === "undefined") {
    return "audio/webm";
  }
  const wanted = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm"];
  return wanted.find((type) => MediaRecorder.isTypeSupported(type));
}

const OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: BIT_RATE,
  isMeteringEnabled: true,
  web: { mimeType: getWebMimeType(), bitsPerSecond: BIT_RATE },
};

export type VoiceTake = { uri: string; durationMs: number; levels: number[] };

export type RecorderProblem = "denied" | "blocked" | "failed" | "tooShort";

/** "full" means nothing more is recorded, but it can still be sent. */
type RecorderPhase = "idle" | "starting" | "recording" | "full" | "stopping";

export function useVoiceRecorder(
  onProblem: (problem: RecorderProblem) => void,
) {
  const recorder = useAudioRecorder(OPTIONS);
  const [phase, setPhaseState] = useState<RecorderPhase>("idle");
  const [durationMs, setDurationMs] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  useMarkMicrophone(phase !== "idle");
  // Taps can come faster than the next render.
  const phaseRef = useRef<RecorderPhase>("idle");
  const allLevelsRef = useRef<number[]>([]);
  const cancelledRef = useRef(false);

  function setPhase(next: RecorderPhase) {
    phaseRef.current = next;
    setPhaseState(next);
  }

  useEffect(() => {
    if (phase !== "recording") return;

    function fill() {
      recorder.pause();
      phaseRef.current = "full";
      setPhaseState("full");
    }
    const timer = setInterval(() => {
      const status = recorder.getStatus();
      allLevelsRef.current.push(toLevel(status.metering ?? -160));
      setLevels(allLevelsRef.current.slice(-SHOWN_LEVELS));
      setDurationMs(Math.min(status.durationMillis, MAX_VOICE_MS));
      if (status.durationMillis >= MAX_VOICE_MS) fill();
    }, MEASURE_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") fill();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [phase, recorder]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (phaseRef.current === "recording" || phaseRef.current === "full") {
        // Leaving the chat throws the recording away.
        void recorder.stop().catch(() => {});
      }
    };
  }, [recorder]);

  async function start() {
    if (phaseRef.current !== "idle") return;
    cancelledRef.current = false;
    allLevelsRef.current = [];
    setLevels([]);
    setDurationMs(0);
    setPhase("starting");
    stopVoice();

    let isPrepared = false;
    try {
      let permission = await AudioModule.getRecordingPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await AudioModule.requestRecordingPermissionsAsync();
      }
      if (!permission.granted) {
        onProblem(permission.canAskAgain ? "denied" : "blocked");
        setPhase("idle");
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      isPrepared = true;
      if (!cancelledRef.current) {
        recorder.record();
        setPhase("recording");
        return;
      }
    } catch {
      if (!cancelledRef.current) onProblem("failed");
    }
    if (isPrepared) await recorder.stop().catch(() => {});
    setPhase("idle");
  }

  async function stop() {
    setPhase("stopping");
    try {
      await recorder.stop();
      return recorder.uri;
    } catch {
      return null;
    } finally {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
      setPhase("idle");
    }
  }

  async function cancel() {
    cancelledRef.current = true;
    if (phaseRef.current === "recording" || phaseRef.current === "full") {
      await stop();
    }
  }

  /** Ends the recording and returns it, or null when there is nothing to send. */
  async function finish(): Promise<VoiceTake | null> {
    if (phaseRef.current === "starting") {
      cancelledRef.current = true;
      return null;
    }
    if (phaseRef.current !== "recording" && phaseRef.current !== "full") {
      return null;
    }
    const takenMs = Math.min(
      Math.round(recorder.getStatus().durationMillis),
      MAX_VOICE_MS,
    );
    const uri = await stop();
    if (takenMs < MIN_VOICE_MS) {
      onProblem("tooShort");
      return null;
    }
    if (!uri) {
      onProblem("failed");
      return null;
    }
    return { uri, durationMs: takenMs, levels: toBars(allLevelsRef.current) };
  }

  return { phase, durationMs, levels, start, cancel, finish };
}
