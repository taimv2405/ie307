import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { useMarkMicrophone } from "@/lib/voice/microphone";

type CapturePhase = "idle" | "starting" | "recording" | "stopping";
type Clip = "sample" | "take";
type AudioError =
  | "microphoneDenied"
  | "microphoneBlocked"
  | "recordingFailed"
  | "recordingInterrupted"
  | "playbackFailed";

const RECORDING_RESULT_TIMEOUT_MS = 3000;

async function restorePlaybackMode() {
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
    shouldRouteThroughEarpiece: false,
    interruptionMode: "doNotMix",
  });
}

export function useSpeakingAudio() {
  const player = useAudioPlayer();
  const playerStatus = useAudioPlayerStatus(player);
  const [clip, setClip] = useState<Clip | null>(null);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [error, setError] = useState<AudioError | null>(null);
  const [phase, setPhase] = useState<CapturePhase>("idle");
  useMarkMicrophone(phase !== "idle");
  const capture = useRef<CapturePhase>("idle");
  const cancelStart = useRef(false);
  const requestingPermission = useRef(false);
  const onRecorded = useRef<((uri: string | null) => void) | null>(null);

  // Lock audio actions before the next render, including rapid taps.
  const transition = useCallback((nextPhase: CapturePhase) => {
    capture.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const finishRecording = useCallback(
    async (keepTake: boolean) => {
      if (capture.current !== "recording") return;

      transition("stopping");
      let resultTimeout: ReturnType<typeof setTimeout> | undefined;
      try {
        if (keepTake) {
          // Android can report a failed stop in the completion event after stop() resolves.
          const result = new Promise<string | null>((resolve) => {
            onRecorded.current = resolve;
            resultTimeout = setTimeout(
              () => resolve(null),
              RECORDING_RESULT_TIMEOUT_MS,
            );
          });
          await recorder.stop();
          const uri = await result;
          if (uri) {
            setRecordingUri(uri);
          } else {
            setError("recordingFailed");
          }
        } else {
          await recorder.stop();
        }
      } catch {
        if (keepTake) setError("recordingFailed");
      } finally {
        clearTimeout(resultTimeout);
        onRecorded.current = null;
        try {
          await restorePlaybackMode();
        } catch {
          setError("playbackFailed");
        } finally {
          transition("idle");
        }
      }
    },
    [recorder, transition],
  );

  useEffect(() => {
    const listener = recorder.addListener("recordingStatusUpdate", (status) => {
      if (!status.isFinished) return;

      if (onRecorded.current) {
        onRecorded.current(status.hasError ? null : status.url);
      } else if (capture.current === "recording") {
        setError("recordingInterrupted");
        void finishRecording(false);
      }
    });
    return () => listener.remove();
  }, [finishRecording, recorder]);

  useFocusEffect(
    useCallback(() => {
      const stopSession = () => {
        cancelStart.current = true;
        try {
          player.pause();
        } catch {
          // Expo can already have released the player during unmount.
        }
        setClip(null);
        if (capture.current === "recording") {
          setError("recordingInterrupted");
          void finishRecording(false);
        }
      };

      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "background" && !requestingPermission.current) {
          stopSession();
        }
      });

      return () => {
        subscription.remove();
        stopSession();
      };
    }, [finishRecording, player]),
  );

  async function startRecording() {
    if (capture.current !== "idle") return;

    cancelStart.current = false;
    transition("starting");
    setError(null);
    let allowsRecording = false;
    let prepared = false;
    let started = false;

    try {
      player.pause();
      setClip(null);
      let permission = await AudioModule.getRecordingPermissionsAsync();
      if (cancelStart.current) return;

      if (!permission.granted && permission.canAskAgain) {
        requestingPermission.current = true;
        try {
          permission = await AudioModule.requestRecordingPermissionsAsync();
        } finally {
          requestingPermission.current = false;
        }
      }
      if (cancelStart.current) return;

      if (!permission.granted) {
        setError(
          permission.canAskAgain ? "microphoneDenied" : "microphoneBlocked",
        );
        return;
      }
      if (AppState.currentState === "background") return;

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      allowsRecording = true;
      if (cancelStart.current) return;

      await recorder.prepareToRecordAsync();
      prepared = true;
      if (cancelStart.current) return;

      recorder.record();
      started = true;
      transition("recording");
    } catch {
      if (!cancelStart.current) setError("recordingFailed");
    } finally {
      if (!started) {
        if (prepared) {
          try {
            await recorder.stop();
          } catch {
            // A cancelled preparation may already have released the recorder.
          }
        }
        try {
          if (allowsRecording) await restorePlaybackMode();
        } catch {
          setError("playbackFailed");
        } finally {
          transition("idle");
        }
      }
    }
  }

  function togglePlayback(nextClip: Clip, source: number | string) {
    if (capture.current !== "idle") return;

    setError(null);
    try {
      player.pause();
      if (
        clip === nextClip &&
        (playerStatus.playing || playerStatus.isBuffering)
      ) {
        setClip(null);
        return;
      }

      player.replace(source);
      player.play();
      setClip(nextClip);
    } catch {
      setClip(null);
      setError("playbackFailed");
    }
  }

  function clearTake() {
    if (capture.current !== "idle") return false;

    try {
      player.pause();
    } catch {
      setError("playbackFailed");
      return false;
    }
    setClip(null);
    setRecordingUri(null);
    setError(null);
    return true;
  }

  return {
    activeClip: playerStatus.playing || playerStatus.isBuffering ? clip : null,
    clearTake,
    loadTake: (uri: string) => {
      if (!clearTake()) return false;
      setRecordingUri(uri);
      return true;
    },
    error: error ?? (clip && playerStatus.error ? "playbackFailed" : null),
    phase,
    recordingUri,
    startRecording,
    stopRecording: () => finishRecording(true),
    togglePlayback,
  };
}
