import { getLeadMs, getSpeechMs, type KarutaCall } from "@ie307/contracts";
import type { AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { AppState } from "react-native";

import { hasVoice, LOCALES } from "@/hooks/use-pronunciation";
import { logger } from "@/lib/logger";

import { openSpeaker } from "./karuta-sounds";

let isWarm = false;

function warmUp() {
  if (isWarm) return;
  Speech.speak("あ", {
    language: LOCALES.ja,
    volume: 0,
    onStart: () => {
      isWarm = true;
    },
  });
}

export function clearSpeaker() {
  Speech.stop()
    .then(openSpeaker)
    .then(warmUp)
    .catch((error: unknown) => {
      logger.error("could not prepare the speaker", error);
    });
}

const START_TIMEOUT_MS = 1_600;
const RIVAL_PITCHES = [1, 0.92, 1.08];

let japaneseVoices: Promise<string[]> | null = null;

function getJapaneseVoices(): Promise<string[]> {
  japaneseVoices ??= Speech.getAvailableVoicesAsync().then(
    (voices) => {
      const japanese = voices
        .filter(({ language }) => language.toLowerCase().startsWith("ja"))
        .map(({ identifier }) => identifier);
      const local = japanese.filter((name) => name.includes("-local"));
      return (local.length > 0 ? local : japanese).sort();
    },
    () => [],
  );
  return japaneseVoices;
}

export type MachineVoice = { voice: string | undefined; pitch: number };

export async function getRivalVoice(rivalId: number): Promise<MachineVoice> {
  const voices = await getJapaneseVoices();
  return {
    voice: voices.length > 0 ? voices[rivalId % voices.length] : undefined,
    pitch: RIVAL_PITCHES[rivalId % RIVAL_PITCHES.length],
  };
}

export const hasJapaneseVoice = () => hasVoice("ja").catch(() => false);

export const isAppAway = () => AppState.currentState === "background";

export function sayJapanese(text: string, onDone?: () => void) {
  if (isAppAway()) return;
  void Speech.stop();
  Speech.speak(text, {
    language: LOCALES.ja,
    onDone,
    onError: onDone,
    onStopped: onDone,
  });
}

type SayCallOptions = {
  call: KarutaCall;
  machine: MachineVoice;
  clip: AudioPlayer | null;
  onStart: (at: number, voice: "clip" | "machine") => void;
  onFail: () => void;
};

export function sayCall({
  call,
  machine,
  clip,
  onStart,
  onFail,
}: SayCallOptions): () => void {
  let isOver = false;
  let hasStarted = false;
  let tail: AudioPlayer | null = clip;
  let subscription: { remove: () => void } | null = null;

  function stop() {
    if (isOver) return;
    isOver = true;
    clearTimeout(watchdog);
    subscription?.remove();
    void Speech.stop();
    tail?.pause();
  }
  function start(at: number) {
    if (isOver || hasStarted) return;
    hasStarted = true;
    clearTimeout(watchdog);
    onStart(at, tail ? "clip" : "machine");
  }
  function fail(error?: unknown) {
    if (isOver) return;
    if (error) logger.error("could not read a karuta call", error);
    stop();
    onFail();
  }
  function speak(text: string, onDone?: () => void) {
    Speech.speak(text, {
      language: LOCALES.ja,
      ...machine,
      onStart: () => {
        isWarm = true;
        start(Date.now());
      },
      onDone,
      onError: fail,
    });
  }
  function sayTail() {
    if (isOver) return;
    if (!tail) {
      speak(call.text);
      return;
    }
    const player = tail;
    subscription = player.addListener("playbackStatusUpdate", (status) => {
      if (status.error) {
        subscription?.remove();
        tail = null;
        speak(call.text);
      } else if (status.playing && status.currentTime > 0) {
        start(Date.now() - status.currentTime * 1_000);
      }
    });
    player
      .seekTo(0)
      .then(() => {
        if (!isOver) player.play();
      })
      .catch(fail);
  }

  const watchdog = setTimeout(fail, START_TIMEOUT_MS);
  if (call.lead) speak(call.lead.text, sayTail);
  else sayTail();
  return stop;
}

const STEP_MS = 60;

export function writeCall(
  { lead, text, reading, particle }: KarutaCall,
  startedAt: number,
  onWrite: (shown: string) => void,
): () => void {
  const leadText = lead?.text ?? "";
  const leadMs = getLeadMs({ lead });
  const noun = text.slice(0, -particle.length);
  const nounMs = getSpeechMs(reading.slice(0, -particle.length));
  const endMs = leadMs + getSpeechMs(reading);
  const cut = (part: string, share: number) =>
    part.slice(0, Math.ceil(Math.min(1, share) * part.length));

  function write() {
    const elapsed = Date.now() - startedAt;
    if (elapsed >= endMs) {
      clearInterval(timer);
      onWrite(leadText + text);
    } else if (elapsed < leadMs) {
      onWrite(cut(leadText, elapsed / leadMs));
    } else {
      onWrite(leadText + cut(noun, (elapsed - leadMs) / nounMs));
    }
  }
  const timer = setInterval(write, STEP_MS);
  write();
  return () => clearInterval(timer);
}
