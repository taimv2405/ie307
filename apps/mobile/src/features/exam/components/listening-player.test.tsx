import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as Speech from "expo-speech";

import { showErrorToast } from "@/components/toast";
import i18n from "@/lib/i18n";

import { ListeningPlayer } from "./listening-player";

jest.mock("expo-speech", () => ({
  stop: jest.fn(() => Promise.resolve()),
  speak: jest.fn(),
  getAvailableVoicesAsync: jest.fn(),
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));

const speak = jest.mocked(Speech.speak);
const getVoices = jest.mocked(Speech.getAvailableVoicesAsync);

function setVoices(...languages: string[]) {
  getVoices.mockResolvedValue(
    languages.map((language) => ({
      identifier: language,
      name: language,
      quality: Speech.VoiceQuality?.Default,
      language,
    })),
  );
}

/** What the phone reports about the text that was read at that place. */
async function report(place: number, event: "onStart" | "onDone") {
  await act(() => {
    (speak.mock.calls[place]?.[1]?.[event] as () => void)();
  });
}

function press() {
  return fireEvent.press(screen.getByTestId("exam-audio-toggle"));
}

beforeEach(async () => {
  jest.clearAllMocks();
  setVoices("en-US", "ja-JP");
  await i18n.changeLanguage("en");
});

function renderPlayer() {
  return render(
    <ListeningPlayer
      audioText="駅はどこですか。"
      canRevealTranscript={false}
    />,
  );
}

it("reads with a language code that Android knows", async () => {
  await renderPlayer();
  await press();
  expect(speak).toHaveBeenCalledWith(
    "駅はどこですか。",
    expect.objectContaining({ language: "ja" }),
  );

  await report(0, "onStart");
  expect(screen.getByText("Stop audio")).toBeOnTheScreen();
  await report(0, "onDone");
  expect(screen.getByText("Play audio")).toBeOnTheScreen();
});

it("says so when the phone has no Japanese voice", async () => {
  setVoices("vi-VN");
  await renderPlayer();
  await press();

  expect(speak).not.toHaveBeenCalled();
  expect(showErrorToast).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Play audio")).toBeOnTheScreen();
});

it("goes on when the end of a stopped turn comes late", async () => {
  await renderPlayer();
  await press();
  await press();
  await press();
  expect(speak).toHaveBeenCalledTimes(2);

  await report(0, "onDone");
  expect(screen.getByText("Stop audio")).toBeOnTheScreen();
});

it("stays silent when the question is left before the voices are known", async () => {
  let answer = (_voices: Speech.Voice[]) => {};
  getVoices.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const view = await renderPlayer();
  await press();
  await view.unmount();
  await act(async () => {
    answer([
      {
        identifier: "ja",
        name: "ja",
        quality: Speech.VoiceQuality?.Default,
        language: "ja-JP",
      },
    ]);
    await Promise.resolve();
  });

  expect(speak).not.toHaveBeenCalled();
  expect(showErrorToast).not.toHaveBeenCalled();
});
