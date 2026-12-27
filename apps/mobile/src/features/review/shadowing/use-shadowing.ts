import type { ShadowedWord } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { showErrorToast } from "@/components/toast";
import { stopVoice } from "@/lib/voice/voice-player";

import { playWav } from "./play-wav";
import { saveWav } from "./save-wav";
import { assessShadowing } from "./shadowing-api";
import { useSample } from "./use-sample";
import { useSentenceRecorder } from "./use-sentence-recorder";
import { joinClips, readPcm, toWav } from "./wav";

export function useShadowing(text: string, revealed: boolean) {
  const { t } = useTranslation();
  const sample = useSample(text);
  const abortRef = useRef<AbortController | null>(null);
  const [picked, setPicked] = useState<ShadowedWord | null>(null);

  const check = useMutation({
    networkMode: "always",
    mutationFn: async (chunks: Uint8Array[]) => {
      const wav = toWav(chunks);
      const controller = new AbortController();
      abortRef.current = controller;
      const uri = await saveWav("shadowing-take", wav);
      const result = await assessShadowing(text, uri, controller.signal);
      return { result, wav, pcm: readPcm(wav) };
    },
    onError: () => {
      if (abortRef.current?.signal.aborted) return;
      showErrorToast(t("review.shadowing.problems.unchecked"));
    },
  });
  const recorder = useSentenceRecorder(check.mutate, (problem) =>
    showErrorToast(t(`review.shadowing.problems.${problem}`)),
  );

  useEffect(() => {
    if (revealed && sample) void playWav(sample.wav);
  }, [revealed, sample]);
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopVoice();
    };
  }, []);

  const phase = recorder.isRecording
    ? ("recording" as const)
    : check.isPending
      ? ("checking" as const)
      : ("idle" as const);

  return {
    isReady: revealed && sample !== undefined,
    phase,
    result: phase === "idle" ? check.data?.result : undefined,
    picked,
    playSentence: () => {
      if (sample) void playWav(sample.wav);
    },
    press: () => {
      if (phase === "recording") recorder.finish();
      else if (phase === "idle") {
        setPicked(null);
        recorder.start();
      }
    },
    playMine: () => {
      if (check.data) void playWav(check.data.wav);
    },
    compare: (word: ShadowedWord) => {
      const { start, heardAt } = word;
      setPicked(word);
      const native = sample?.words.find((other) => other.start === start);
      if (!sample || !native || !heardAt || !check.data) return;
      void playWav(
        joinClips([
          { pcm: sample.pcm, fromMs: native.fromMs, toMs: native.toMs },
          { pcm: check.data.pcm, ...heardAt },
        ]),
      );
    },
  };
}
export type Shadowing = ReturnType<typeof useShadowing>;
