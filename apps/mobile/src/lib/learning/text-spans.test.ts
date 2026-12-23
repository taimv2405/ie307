import { parseMarkedText, toSegments } from "./text-spans";

describe("text spans", () => {
  test("parses separated phrasal verbs into spans", () => {
    expect(parseMarkedText("I [looked] it [up].")).toEqual({
      text: "I looked it up.",
      spans: [
        { start: 2, end: 8 },
        { start: 12, end: 14 },
      ],
    });
  });

  test("splits text into segments that rebuild the sentence", () => {
    const { text, spans } = parseMarkedText("[切符]を二枚ください。");
    const segments = toSegments(text, spans);

    expect(segments).toEqual([
      { start: 0, text: "切符", highlighted: true },
      { start: 2, text: "を二枚ください。", highlighted: false },
    ]);
    expect(segments.map((segment) => segment.text).join("")).toBe(text);
  });

  test("orders spans before splitting", () => {
    const segments = toSegments("a b c", [
      { start: 4, end: 5 },
      { start: 0, end: 1 },
    ]);

    expect(segments.map((segment) => segment.text)).toEqual(["a", " b ", "c"]);
  });
});
