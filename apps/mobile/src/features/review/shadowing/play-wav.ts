import * as Speech from "expo-speech";

import { stopVoice, toggleVoice } from "@/lib/voice/voice-player";

import { saveWav } from "./save-wav";

let count = 0;

export function playWav(wav: Uint8Array) {
  void Speech.stop();
  stopVoice();
  count += 1;
  const name = `shadowing-play-${count % 2}`;
  return toggleVoice(`shadowing-${count}`, () => saveWav(name, wav));
}
