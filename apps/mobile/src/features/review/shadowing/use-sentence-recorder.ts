import { MAX_SHADOWING_MS, SHADOWING_SAMPLE_RATE } from "@ie307/contracts";
import {
  type AudioStreamBuffer,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
} from "expo-audio";
import * as Speech from "expo-speech";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";

import { stopVoice } from "@/lib/voice/voice-player";

import { listenForEnd, measureDb, type SpeechMoment } from "./listen-for-end";

export type SentenceProblem = "denied" | "blocked" | "failed" | "nothing";

type Take = { chunks: Uint8Array[]; moments: SpeechMoment[] };

export function useSentenceRecorder(
  onRecorded: (chunks: Uint8Array[]) => void,
  onProblem: (problem: SentenceProblem) => void,
) {
  const [isRecording, setIsRecording] = useState(false);
  const takeRef = useRef<Take | null>(null);
  const { stream } = useAudioStream({
    sampleRate: SHADOWING_SAMPLE_RATE,
    channels: 1,
    encoding: "int16",
    onBuffer: receive,
  });

  function end(): Take | null {
    const take = takeRef.current;
    takeRef.current = null;
    setIsRecording(false);
    if (!take) return null;
    stream.stop();
    void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    return take;
  }

  function receive({ data, sampleRate }: AudioStreamBuffer) {
    const take = takeRef.current;
    if (!take) return;
    if (sampleRate !== SHADOWING_SAMPLE_RATE) {
      end();
      onProblem("failed");
      return;
    }
    const chunk = new Uint8Array(data).slice();
    const samples = new Int16Array(chunk.buffer);
    take.chunks.push(chunk);
    take.moments.push({
      db: measureDb(samples),
      durationMs: (samples.length / sampleRate) * 1000,
    });

    const state = listenForEnd(take.moments);
    const totalMs = take.moments.reduce(
      (sum, { durationMs }) => sum + durationMs,
      0,
    );
    if (state === "nothing") {
      end();
      onProblem("nothing");
    } else if (state === "finished" || totalMs >= MAX_SHADOWING_MS) {
      finish();
    }
  }

  function finish() {
    const take = end();
    if (take && take.chunks.length > 0) onRecorded(take.chunks);
  }

  async function start() {
    if (takeRef.current) return;
    const take: Take = { chunks: [], moments: [] };
    takeRef.current = take;
    setIsRecording(true);
    stopVoice();
    void Speech.stop();

    try {
      let permission = await getRecordingPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await requestRecordingPermissionsAsync();
      }
      if (takeRef.current !== take) return;
      if (!permission.granted) {
        end();
        onProblem(permission.canAskAgain ? "denied" : "blocked");
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      if (takeRef.current !== take) return;
      await stream.start();
      if (takeRef.current !== take) stream.stop();
    } catch {
      if (takeRef.current !== take) return;
      end();
      onProblem("failed");
    }
  }

  const discard = useEffectEvent(() => void end());
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") discard();
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    return () => {
      if (!takeRef.current) return;
      takeRef.current = null;
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
  }, []);

  return { isRecording, start: () => void start(), finish };
}
