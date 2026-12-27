import { act, renderHook } from "@testing-library/react-native";
import * as Speech from "expo-speech";

import { useSentenceSpeech } from "./use-sentence-speech";

jest.mock("expo-speech", () => ({
  stop: jest.fn(() => Promise.resolve()),
  speak: jest.fn(),
}));
// Jest cannot load the library behind it.
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));

it("reads with a language code that Android knows", async () => {
  const sentences = [
    { id: 1, sortOrder: 0, text: "雨です。" },
    { id: 2, sortOrder: 1, text: "寒いです。" },
  ];
  const { result } = await renderHook(() => useSentenceSpeech(sentences));
  await act(() => result.current.play());

  const calls = jest.mocked(Speech.speak).mock.calls;
  expect(calls.map(([text, options]) => [text, options?.language])).toEqual([
    ["雨です。", "ja"],
    ["寒いです。", "ja"],
  ]);
});
