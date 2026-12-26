import {
  type AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";
import { create } from "zustand";

type VoicePlayback = {
  /** The message that is loaded. Only one can play at a time. */
  key: string | null;
  phase: "loading" | "playing" | "paused" | "failed";
  positionMs: number;
};

const NOTHING: VoicePlayback = { key: null, phase: "paused", positionMs: 0 };

export const useVoicePlayback = create<VoicePlayback>(() => NOTHING);

let player: AudioPlayer | null = null;
let latestRequest = 0;

export function stopVoice() {
  latestRequest += 1;
  player?.remove();
  player = null;
  useVoicePlayback.setState(NOTHING);
}

/** Plays a recording, or pauses it when it is the one playing. */
export async function toggleVoice(key: string, load: () => Promise<string>) {
  const current = useVoicePlayback.getState();
  if (current.key === key && current.phase === "loading") return;
  if (current.key === key && player) {
    if (current.phase === "playing") {
      player.pause();
      useVoicePlayback.setState({ phase: "paused" });
    } else {
      player.play();
      useVoicePlayback.setState({ phase: "playing" });
    }
    return;
  }

  stopVoice();
  const request = latestRequest;
  useVoicePlayback.setState({ key, phase: "loading" });
  try {
    const uri = await load();
    if (request !== latestRequest) return;
    // Heard through the speaker, even when the phone is set to silent.
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
    });
    if (request !== latestRequest) return;

    const next = createAudioPlayer(uri, { updateInterval: 100 });
    player = next;
    next.addListener("playbackStatusUpdate", (status) => {
      if (player !== next) return;
      if (status.error) {
        stopVoice();
        useVoicePlayback.setState({ key, phase: "failed" });
      } else if (status.didJustFinish) {
        stopVoice();
      } else {
        useVoicePlayback.setState({ positionMs: status.currentTime * 1000 });
      }
    });
    next.play();
    useVoicePlayback.setState({ phase: "playing" });
  } catch {
    if (request === latestRequest) {
      stopVoice();
      useVoicePlayback.setState({ key, phase: "failed" });
    }
  }
}
