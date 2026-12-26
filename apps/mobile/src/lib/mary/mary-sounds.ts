import type { JlptLevel, MaryHaunting } from "@ie307/contracts";
import {
  type AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";
import * as Speech from "expo-speech";

import { hasVoice, LOCALES } from "@/hooks/use-pronunciation";
import { logger } from "@/lib/logger";
import { stopVoice } from "@/lib/voice/voice-player";

import { devLog } from "./dev-log";

const EFFECTS = {
  ring: require("../../../assets/audio/mary/ring.m4a"),
  slam: require("../../../assets/audio/mary/slam.m4a"),
  heartbeat: require("../../../assets/audio/mary/heartbeat.m4a"),
  scare: require("../../../assets/audio/mary/scare.m4a"),
  steps: require("../../../assets/audio/mary/steps.m4a"),
  meow: require("../../../assets/audio/mary/meow.m4a"),
} as const;
export type MaryEffect = keyof typeof EFFECTS;

const BACKGROUND_VOLUME: Record<JlptLevel, number> = {
  N5: 1,
  N4: 1,
  N3: 0.5,
  N2: 0.16,
  N1: 0.16,
};
const WHISPER_RATE: Record<MaryHaunting, number> = { ghost: 0.86, cat: 1.04 };
const MACHINE_VOICE = {
  ghost: { rate: 0.7, pitch: 0.65 },
  cat: { rate: 0.85, pitch: 1.4 },
} as const;
const BACKGROUND_FIRST_MS = 1_100;
const BACKGROUND_LAST_MS = 900;

export type MaryVoice =
  { kind: "recording"; uri: string } | { kind: "machine"; text: string };

function release(player: AudioPlayer) {
  try {
    player.pause();
    player.remove();
    player.release();
  } catch {
    return;
  }
}

export function playEffect(name: MaryEffect, { isLoop = false } = {}) {
  let isStopped = false;
  let player: AudioPlayer | null = null;

  function stop() {
    isStopped = true;
    if (player) release(player);
    player = null;
  }

  setAudioModeAsync({
    playsInSilentMode: false,
    allowsRecording: false,
    shouldRouteThroughEarpiece: false,
  })
    .then(() => {
      if (isStopped) return;
      const next = createAudioPlayer(EFFECTS[name]);
      player = next;
      next.loop = isLoop;
      next.addListener("playbackStatusUpdate", (status) => {
        if (status.didJustFinish && !isLoop) stop();
      });
      next.play();
    })
    .catch((error: unknown) => logger.error("could not play a sound", error));
  return stop;
}

export function setEarpiece(isOn: boolean) {
  return setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
    shouldRouteThroughEarpiece: isOn,
  });
}

export function hasJapaneseVoice() {
  return hasVoice("ja");
}

type PlayCallOptions = {
  voice: MaryVoice | null;
  backgroundUri: string | null;
  haunting: MaryHaunting;
  level: JlptLevel;
  isEarpiece: boolean;
  onEnd: () => void;
  onFail: () => void;
};

export function playCall({
  voice,
  backgroundUri,
  haunting,
  level,
  isEarpiece,
  onEnd,
  onFail,
}: PlayCallOptions) {
  const players: AudioPlayer[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  let isOver = false;

  function stop() {
    if (isOver) return;
    isOver = true;
    timers.forEach(clearTimeout);
    players.forEach(release);
    if (voice?.kind === "machine") void Speech.stop();
  }
  function end() {
    devLog("call", "end");
    timers.push(
      setTimeout(() => {
        if (isOver) return;
        stop();
        onEnd();
      }, BACKGROUND_LAST_MS),
    );
  }
  function fail(error: unknown) {
    if (isOver) return;
    logger.error("could not play a call", error);
    stop();
    onFail();
  }
  function add(uri: string) {
    const player = createAudioPlayer(uri);
    players.push(player);
    return player;
  }

  function speak() {
    if (isOver) return;
    devLog("call", "speak", { kind: voice?.kind, isEarpiece, haunting });
    if (!voice) {
      end();
    } else if (voice.kind === "machine") {
      Speech.speak(voice.text, {
        language: LOCALES.ja,
        ...MACHINE_VOICE[haunting],
        onDone: end,
        onError: fail,
      });
    } else {
      const player = add(voice.uri);
      player.shouldCorrectPitch = false;
      player.setPlaybackRate(WHISPER_RATE[haunting]);
      player.addListener("playbackStatusUpdate", (status) => {
        if (status.error) fail(status.error);
        else if (status.didJustFinish) end();
      });
      player.play();
    }
  }

  stopVoice();
  setEarpiece(isEarpiece)
    .then(() => {
      if (isOver) return;
      if (backgroundUri) {
        const background = add(backgroundUri);
        background.loop = true;
        background.volume = BACKGROUND_VOLUME[level];
        background.play();
      }
      timers.push(setTimeout(speak, backgroundUri ? BACKGROUND_FIRST_MS : 0));
    })
    .catch(fail);
  return stop;
}

export function sayLine(
  text: string,
  haunting: MaryHaunting,
  onDone?: () => void,
) {
  Speech.speak(text, {
    language: LOCALES.ja,
    ...MACHINE_VOICE[haunting],
    onDone,
  });
  return () => void Speech.stop();
}
