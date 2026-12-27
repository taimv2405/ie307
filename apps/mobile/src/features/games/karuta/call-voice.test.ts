import { getLeadMs, getSpeechMs } from "@ie307/contracts";

import { writeCall } from "./call-voice";

jest.mock("expo-speech", () => ({}));
jest.mock("expo-audio", () => ({}));
jest.mock("@/hooks/use-pronunciation", () => ({ LOCALES: {} }));
jest.mock("./karuta-sounds", () => ({ openSpeaker: jest.fn() }));

const LEAD = { text: "暗いですね。", reading: "くらいですね。" };
const CALL = {
  lead: LEAD,
  text: "電話を",
  reading: "でんわを",
  particle: "を",
  clipId: null,
};

afterEach(() => jest.useRealTimers());

it("writes the particle only once the voice has said it", () => {
  jest.useFakeTimers();
  const onWrite = jest.fn();
  const getShown = () => onWrite.mock.lastCall[0];
  writeCall(CALL, Date.now(), onWrite);
  expect(getShown()).toBe("");

  const leadMs = getLeadMs(CALL);
  jest.advanceTimersByTime(leadMs / 2);
  expect(LEAD.text.startsWith(getShown())).toBe(true);
  expect(getShown()).not.toBe(LEAD.text);

  const endMs = leadMs + getSpeechMs(CALL.reading);
  jest.advanceTimersByTime(endMs - leadMs / 2 - 10);
  expect(getShown()).toBe(`${LEAD.text}電話`);
  jest.advanceTimersByTime(80);
  expect(getShown()).toBe(`${LEAD.text}電話を`);
  expect(jest.getTimerCount()).toBe(0);
});

it("catches up when it is asked for late", () => {
  jest.useFakeTimers();
  const onWrite = jest.fn();
  writeCall(CALL, Date.now() - 20_000, onWrite);
  expect(onWrite).toHaveBeenLastCalledWith(`${LEAD.text}電話を`);
});
