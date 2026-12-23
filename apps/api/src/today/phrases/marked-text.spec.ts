import { expect, it } from "vitest";
import { parseMarkedText } from "./marked-text.js";

it("turns brackets into spans, also when the phrase is split up", () => {
  expect(parseMarkedText("I [looked] it [up].")).toEqual({
    text: "I looked it up.",
    spans: [
      { start: 2, end: 8 },
      { start: 12, end: 14 },
    ],
  });
});
