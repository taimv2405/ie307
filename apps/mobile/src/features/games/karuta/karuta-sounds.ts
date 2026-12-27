import {
  type AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";

import { logger } from "@/lib/logger";

const SOUNDS = {
  slap: require("../../../../assets/audio/karuta/slap.m4a"),
  clack: require("../../../../assets/audio/karuta/clack.m4a"),
  miss: require("../../../../assets/audio/karuta/miss.m4a"),
} as const;
export type KarutaSound = keyof typeof SOUNDS;

export function releasePlayer(player: AudioPlayer) {
  try {
    player.pause();
    player.remove();
  } catch (error) {
    logger.error("could not release a karuta sound", error);
  }
}

export async function openSpeaker() {
  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
  });
}

export function createKarutaSounds() {
  const players = new Map<KarutaSound, AudioPlayer>();

  return {
    play(name: KarutaSound) {
      try {
        const player = players.get(name) ?? createAudioPlayer(SOUNDS[name]);
        players.set(name, player);
        void player.seekTo(0);
        player.play();
      } catch (error) {
        logger.error("could not play a karuta sound", error);
      }
    },
    release() {
      players.forEach(releasePlayer);
      players.clear();
    },
  };
}
export type KarutaSounds = ReturnType<typeof createKarutaSounds>;
