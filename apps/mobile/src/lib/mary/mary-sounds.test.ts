import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as Speech from "expo-speech";

import { playCall, playEffect } from "./mary-sounds";

type Status = { didJustFinish?: boolean; error?: string };

const mockPlayers: {
  source: unknown;
  calls: string[];
  volume: number;
  loop: boolean;
  shouldCorrectPitch: boolean;
  rate: number;
  tell: (status: Status) => void;
}[] = [];
jest.mock("expo-audio", () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn((source: unknown) => {
    const player = {
      source,
      calls: [] as string[],
      volume: 1,
      loop: false,
      shouldCorrectPitch: true,
      rate: 1,
      tell: (_status: Status) => undefined,
      play: () => player.calls.push("play"),
      pause: () => player.calls.push("pause"),
      remove: () => player.calls.push("remove"),
      release: () => player.calls.push("release"),
      setPlaybackRate: (rate: number) => {
        player.rate = rate;
      },
      addListener: (_name: string, listener: (status: Status) => undefined) => {
        player.tell = listener;
      },
    };
    mockPlayers.push(player);
    return player;
  }),
}));
jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/hooks/use-pronunciation", () => ({
  LOCALES: { ja: "ja" },
  hasVoice: () => Promise.resolve(true),
}));
jest.mock("@/lib/voice/voice-player", () => ({ stopVoice: jest.fn() }));

const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);
const RELEASED = ["play", "pause", "remove", "release"];

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  mockPlayers.length = 0;
});
afterEach(() => jest.useRealTimers());

const start = (options: Partial<Parameters<typeof playCall>[0]> = {}) => {
  const onEnd = jest.fn();
  const stop = playCall({
    voice: { kind: "recording", uri: "voice" },
    backgroundUri: "place",
    haunting: "ghost",
    level: "N5",
    isEarpiece: true,
    onEnd,
    onFail: jest.fn(),
    ...options,
  });
  return { stop, onEnd };
};

it("really silences a ring that is stopped", async () => {
  const stop = playEffect("ring", { isLoop: true });
  await wait(1);
  expect(mockPlayers[0]).toMatchObject({ loop: true, calls: ["play"] });
  stop();
  expect(mockPlayers[0].calls).toEqual(RELEASED);
});

it("does not start a sound that was stopped before it began", async () => {
  playEffect("ring")();
  await wait(1);
  expect(createAudioPlayer).not.toHaveBeenCalled();
});

it("plays a whisper low and slow over its background, at the ear", async () => {
  const { onEnd } = start();
  await wait(2_000);
  expect(setAudioModeAsync).toHaveBeenCalledWith(
    expect.objectContaining({ shouldRouteThroughEarpiece: true }),
  );
  const [background, voice] = mockPlayers;
  expect(background).toMatchObject({ source: "place", loop: true, volume: 1 });
  expect(voice).toMatchObject({
    source: "voice",
    shouldCorrectPitch: false,
    rate: 0.86,
  });
  voice.tell({ didJustFinish: true });
  await wait(1_000);
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(mockPlayers.map(({ calls }) => calls)).toEqual([RELEASED, RELEASED]);
});

it.each([
  ["N5", 1],
  ["N4", 1],
  ["N3", 0.5],
  ["N2", 0.16],
  ["N1", 0.16],
] as const)("plays the background for %s at %d", async (level, volume) => {
  const { stop } = start({ level });
  await wait(1);
  expect(mockPlayers[0].volume).toBe(volume);
  stop();
});

it("stops the voice of the phone too", async () => {
  const { stop, onEnd } = start({
    voice: { kind: "machine", text: "もしもし" },
  });
  await wait(2_000);
  expect(Speech.speak).toHaveBeenCalledWith(
    "もしもし",
    expect.objectContaining({ language: "ja", rate: 0.7, pitch: 0.65 }),
  );
  stop();
  await wait(2_000);
  expect(Speech.stop).toHaveBeenCalled();
  expect(onEnd).not.toHaveBeenCalled();
});
