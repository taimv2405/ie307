import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";

import { getAudioSize } from "./save-call-audio";
import { useWhisper } from "./use-whisper";

type Listener = (event: object) => void;

const mockListeners = new Map<string, Set<Listener>>();
const mockSpeech = {
  isRecognitionAvailable: jest.fn(() => true),
  supportsRecording: jest.fn(() => true),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: true, canAskAgain: true }),
  ),
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
  addListener: (name: string, listener: Listener) => {
    const group = mockListeners.get(name) ?? new Set();
    mockListeners.set(name, group.add(listener));
    return { remove: () => group.delete(listener) };
  },
};
jest.mock("./speech-module", () => ({
  loadSpeechModule: () => Promise.resolve(mockSpeech),
}));
jest.mock("@/lib/voice/voice-player", () => ({ stopVoice: jest.fn() }));
jest.mock("./mary-api", () => ({}));
jest.mock("./save-call-audio", () => ({
  deleteAudio: jest.fn(),
  getAudioSize: jest.fn(() => 44 + 32 * 4_000),
}));

const emit = (name: string, event: object = {}) =>
  act(() => {
    for (const listener of [...(mockListeners.get(name) ?? [])]) {
      listener(event);
    }
  });
const say = (isFinal: boolean, ...texts: string[]) =>
  emit("result", {
    isFinal,
    results: texts.map((transcript) => ({ transcript })),
  });
const flush = () => act(() => jest.advanceTimersByTimeAsync(50));

async function begin() {
  const hook = await renderHook(() => useWhisper("policeBox", "ghost"));
  await act(() => hook.result.current.start());
  await flush();
  return hook;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  jest.clearAllMocks();
  mockListeners.clear();
  mockSpeech.isRecognitionAvailable.mockReturnValue(true);
  mockSpeech.supportsRecording.mockReturnValue(true);
  jest.mocked(getAudioSize).mockReturnValue(44 + 32 * 4_000);
  mockSpeech.requestPermissionsAsync.mockResolvedValue({
    granted: true,
    canAskAgain: true,
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it("keeps the recording once the whole line was heard in pieces", async () => {
  const { result } = await begin();
  expect(result.current.state).toMatchObject({ phase: "listening" });
  expect(mockSpeech.start).toHaveBeenCalledWith(
    expect.objectContaining({
      lang: "ja-JP",
      recordingOptions: expect.objectContaining({ persist: true }),
    }),
  );
  await say(true, "もしもし 私メリー", "もしもし 私めリー");
  expect(mockSpeech.stop).not.toHaveBeenCalled();
  await say(false, "今 交番に");
  await say(true, " 今 交番にいるの");
  await act(() => jest.advanceTimersByTimeAsync(800));
  expect(mockSpeech.stop).toHaveBeenCalledTimes(1);

  await emit("audioend", { uri: "file:///whisper.wav" });
  await emit("end");
  expect(result.current.state).toMatchObject({
    phase: "ready",
    take: { uri: "file:///whisper.wav", durationMs: 4_000 },
  });
  expect(result.current.failures).toBe(0);
});

it.each([
  ["noPlace", ["お前は本当にうるさいな"]],
  ["notWhole", ["交番"]],
  ["notHeard", []],
] as const)("counts a failed try: %s", async (problem, texts) => {
  const { result } = await begin();
  if (texts.length > 0) await say(true, ...texts);
  await act(() => result.current.stop());
  await emit("audioend", { uri: "file:///whisper.wav" });
  await emit("end");
  expect(result.current.state).toMatchObject({ phase: "idle", problem });
  expect(result.current.failures).toBe(1);
});

it("does not send a recording that is too big", async () => {
  jest.mocked(getAudioSize).mockReturnValueOnce(700 * 1024);
  const { result } = await begin();
  await say(true, "もしもし 私メリー 今 交番にいるの");
  await emit("audioend", { uri: "file:///whisper.wav" });
  await emit("end");
  expect(result.current.state).toMatchObject({ problem: "failed" });
});

it("stops by itself after twelve seconds", async () => {
  await begin();
  await act(() => jest.advanceTimersByTimeAsync(12_000));
  expect(mockSpeech.stop).toHaveBeenCalledTimes(1);
});

it("explains a refused microphone and a phone without recognition", async () => {
  mockSpeech.requestPermissionsAsync.mockResolvedValue({
    granted: false,
    canAskAgain: false,
  });
  const blocked = await begin();
  expect(blocked.result.current.state).toMatchObject({ problem: "blocked" });
  mockSpeech.supportsRecording.mockReturnValue(false);
  const unsupported = await begin();
  expect(unsupported.result.current.state).toMatchObject({
    problem: "unavailable",
  });
  expect(mockSpeech.start).not.toHaveBeenCalled();
});

it("throws the recording away when the app goes to the background", async () => {
  const listeners: ((state: string) => void)[] = [];
  jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_name, listener) => {
      listeners.push(listener as (state: string) => void);
      return { remove: jest.fn() } as never;
    });
  const { result } = await begin();
  await act(() => listeners.forEach((listener) => listener("background")));
  expect(mockSpeech.abort).toHaveBeenCalled();
  expect(result.current.state).toMatchObject({ phase: "idle", problem: null });
  expect(result.current.failures).toBe(0);
});
