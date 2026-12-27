import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { AudioStreamBuffer, AudioStreamOptions } from "expo-audio";

import "@/lib/i18n";
import { createTestCard } from "@/lib/learning/test-card";

import { ReviewCard } from "./review-card";
import { playWav } from "../shadowing/play-wav";
import { assessShadowing, fetchSample } from "../shadowing/shadowing-api";
import { readPcm } from "../shadowing/wav";

const mockStream = { start: jest.fn(), stop: jest.fn() };
let mockOptions: AudioStreamOptions;

jest.mock("lucide-react-native", () => ({
  Mic: () => null,
  Play: () => null,
  Square: () => null,
  Volume2: () => null,
}));
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  FadeIn: { duration: () => undefined },
}));
jest.mock("expo-audio", () => ({
  getRecordingPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: jest.fn(async () => {}),
  createAudioPlayer: jest.fn(),
  useAudioStream: (options: AudioStreamOptions) => {
    mockOptions = options;
    return { stream: mockStream, isStreaming: false };
  },
}));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("expo-speech", () => ({ stop: jest.fn(async () => {}) }));
jest.mock("../shadowing/play-wav", () => ({ playWav: jest.fn() }));
jest.mock("../shadowing/save-wav", () => ({
  saveWav: jest.fn(async () => "file:///take.wav"),
}));
jest.mock("../shadowing/shadowing-api", () => ({
  fetchSample: jest.fn(),
  assessShadowing: jest.fn(),
}));

const TEXT = "京都に止まりますか。";
const card = createTestCard({
  headword: "止まる",
  context: {
    text: TEXT,
    translation: "Có dừng ở Kyoto không?",
    spans: [{ start: 3, end: 8 }],
    activityId: null,
  },
});
const SAMPLE = {
  wav: new Uint8Array([1]),
  pcm: new Uint8Array(32 * 2000).fill(1),
  words: [
    { start: 0, end: 2, fromMs: 0, toMs: 400 },
    { start: 3, end: 6, fromMs: 500, toMs: 900 },
  ],
};

let client: QueryClient;

function show(revealed: boolean) {
  return (
    <QueryClientProvider client={client}>
      <ReviewCard
        card={card}
        revealed={revealed}
        onReveal={jest.fn()}
        onPlay={jest.fn()}
      />
    </QueryClientProvider>
  );
}

function hear(ms: number, value: number) {
  const data = new Int16Array(16 * ms).fill(value).buffer;
  return act(async () =>
    mockOptions.onBuffer?.({
      data,
      sampleRate: 16_000,
      channels: 1,
      timestamp: 0,
    } satisfies AudioStreamBuffer),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
});

afterEach(() => client.clear());

it("compares what the learner repeats with the sample", async () => {
  jest.mocked(fetchSample).mockResolvedValue(SAMPLE);
  jest.mocked(assessShadowing).mockResolvedValue({
    scores: { total: 62, accuracy: 54, fluency: 90, completeness: 60 },
    words: [
      { start: 0, end: 2, result: "missed", score: 0, heardAt: null },
      {
        start: 3,
        end: 6,
        result: "again",
        score: 54,
        heardAt: { fromMs: 200, toMs: 500 },
      },
    ],
  });
  const { rerender } = await render(show(false));
  expect(playWav).not.toHaveBeenCalled();
  expect(screen.queryByTestId("shadowing-record")).toBeNull();

  await rerender(show(true));
  await screen.findByTestId("shadowing-record");
  expect(playWav).toHaveBeenCalledWith(SAMPLE.wav);

  await fireEvent.press(screen.getByTestId("shadowing-record"));
  await hear(1000, 8000);
  expect(assessShadowing).not.toHaveBeenCalled();
  await hear(1400, 0);

  await fireEvent.press(await screen.findByTestId("shadowing-word-1"));
  expect(mockStream.stop).toHaveBeenCalled();
  expect(assessShadowing).toHaveBeenCalledWith(
    TEXT,
    "file:///take.wav",
    expect.anything(),
  );
  const played = readPcm(jest.mocked(playWav).mock.lastCall![0]);
  expect(played.length / 32).toBe(520 + 350 + 420);
  expect(screen.getByText("62")).toBeTruthy();
  expect(screen.getByTestId("shadowing-hint")).toHaveTextContent(/54/);

  await fireEvent.press(screen.getByTestId("shadowing-play-mine"));
  const mine = readPcm(jest.mocked(playWav).mock.lastCall![0]);
  expect(mine.length / 32).toBe(2400);
});

it("stays a normal card without a sample", async () => {
  jest.mocked(fetchSample).mockRejectedValue(new Error("offline"));
  await render(show(true));

  expect(await screen.findByText("Có dừng ở Kyoto không?")).toBeTruthy();
  expect(screen.queryByTestId("shadowing-record")).toBeNull();
  expect(playWav).not.toHaveBeenCalled();
});
