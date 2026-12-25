import { act, renderHook } from "@testing-library/react-native";
import * as Speech from "expo-speech";

import "@/lib/i18n";

import { usePronunciation } from "./use-pronunciation";

jest.mock("expo-speech", () => ({
  getAvailableVoicesAsync: jest.fn(),
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
}));
jest.mock("sonner-native", () => ({ toast: {}, Toaster: () => null }));

it("does not start speaking after the screen was left", async () => {
  let answer: (voices: Speech.Voice[]) => void = () => {};
  jest.mocked(Speech.getAvailableVoicesAsync).mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const { result, unmount } = await renderHook(usePronunciation);

  const spoken = result.current("coffee");
  await act(async () => {});
  await unmount();
  await act(async () => {
    answer([{ language: "en-US" } as Speech.Voice]);
    await spoken;
  });
  expect(Speech.speak).not.toHaveBeenCalled();
});
