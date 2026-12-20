import { act, renderHook } from "@testing-library/react-native";
import {
  AudioModule,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from "expo-audio";

import { useSpeakingAudio } from "./use-speaking-audio";

jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));
jest.mock("expo-audio", () => ({
  AudioModule: {
    getRecordingPermissionsAsync: jest.fn(),
    requestRecordingPermissionsAsync: jest.fn(),
  },
  RecordingPresets: { HIGH_QUALITY: {} },
  setAudioModeAsync: jest.fn(async () => undefined),
  useAudioPlayer: jest.fn(),
  useAudioPlayerStatus: jest.fn(),
  useAudioRecorder: jest.fn(),
}));

const player = {
  pause: jest.fn(),
  play: jest.fn(),
  replace: jest.fn(),
};

const recorder = {
  addListener: jest.fn<
    { remove: () => void },
    [string, NonNullable<Parameters<typeof useAudioRecorder>[1]>]
  >(() => ({ remove: jest.fn() })),
  prepareToRecordAsync: jest.fn(async () => undefined),
  record: jest.fn(),
  stop: jest.fn(async () => undefined),
};

type Permission = Awaited<
  ReturnType<typeof AudioModule.getRecordingPermissionsAsync>
>;

function permission(granted: boolean, canAskAgain: boolean): Permission {
  return {
    granted,
    canAskAgain,
    expires: "never",
    status: (granted ? "granted" : "denied") as Permission["status"],
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(useAudioPlayer)
    .mockReturnValue(player as unknown as ReturnType<typeof useAudioPlayer>);
  jest.mocked(useAudioPlayerStatus).mockReturnValue({
    playing: false,
    isBuffering: false,
  } as ReturnType<typeof useAudioPlayerStatus>);
  jest
    .mocked(useAudioRecorder)
    .mockReturnValue(
      recorder as unknown as ReturnType<typeof useAudioRecorder>,
    );
  jest
    .mocked(AudioModule.getRecordingPermissionsAsync)
    .mockResolvedValue(permission(true, true));
});

it("explains blocked permission without starting the recorder or prompting again", async () => {
  jest
    .mocked(AudioModule.getRecordingPermissionsAsync)
    .mockResolvedValue(permission(false, false));
  const { result } = await renderHook(useSpeakingAudio);

  await act(() => result.current.startRecording());

  expect(result.current.phase).toBe("idle");
  expect(result.current.error).toBe("microphoneBlocked");
  expect(AudioModule.requestRecordingPermissionsAsync).not.toHaveBeenCalled();
  expect(recorder.record).not.toHaveBeenCalled();
});

it("keeps the previous take when the native completion event reports a failed retake", async () => {
  const { result } = await renderHook(useSpeakingAudio);
  const [, onRecordingStatus] = recorder.addListener.mock.calls[0];

  const previousTake = "file:///cache/previous.m4a";
  await act(() => result.current.startRecording());
  expect(result.current.phase).toBe("recording");
  expect(result.current.clearTake()).toBe(false);

  recorder.stop.mockImplementationOnce(async () => {
    onRecordingStatus({
      id: "recorder",
      isFinished: true,
      hasError: false,
      error: null,
      url: previousTake,
    });
  });
  await act(() => result.current.stopRecording());
  expect(result.current.recordingUri).toBe(previousTake);
  expect(setAudioModeAsync).toHaveBeenLastCalledWith({
    allowsRecording: false,
    playsInSilentMode: true,
    shouldRouteThroughEarpiece: false,
    interruptionMode: "doNotMix",
  });
  await act(() => result.current.togglePlayback("take", previousTake));
  expect(player.replace).toHaveBeenCalledWith(previousTake);
  expect(player.play).toHaveBeenCalled();

  await act(() => result.current.startRecording());
  recorder.stop.mockImplementationOnce(async () => {
    onRecordingStatus({
      id: "recorder",
      isFinished: true,
      hasError: true,
      error: "Stop failed",
      url: null,
    });
  });
  await act(() => result.current.stopRecording());

  expect(result.current.phase).toBe("idle");
  expect(result.current.error).toBe("recordingFailed");
  expect(result.current.recordingUri).toBe(previousTake);
});
