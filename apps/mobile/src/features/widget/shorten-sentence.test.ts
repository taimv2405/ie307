import { shortenSentence } from "./shorten-sentence";

function shorten(text: string, words: string[], maxLength: number) {
  const spans = words.map((word) => {
    const start = text.indexOf(word);
    return { start, end: start + word.length };
  });
  const result = shortenSentence(text, spans, maxLength);
  return {
    text: result.text,
    marked: result.spans.map(({ start, end }) => result.text.slice(start, end)),
  };
}

const LONG = `${"before ".repeat(500)}take a break ${"after ".repeat(500)}`;

describe("shortenSentence", () => {
  test("keeps a sentence that fits", () => {
    expect(shorten("Let us take a break.", ["take a break"], 20)).toEqual({
      text: "Let us take a break.",
      marked: ["take a break"],
    });
  });

  test("keeps whole words around the marked one", () => {
    expect(shorten(LONG, ["take a break"], 40)).toEqual({
      text: "… before before take a break after after …",
      marked: ["take a break"],
    });
  });

  test("uses the free room when the marked word is near an end", () => {
    expect(
      shorten("Take a break now and then, my friend.", ["Take"], 20),
    ).toEqual({
      text: "Take a break now and …",
      marked: ["Take"],
    });
    expect(shorten("You should now and then rest.", ["rest"], 20)).toEqual({
      text: "… now and then rest.",
      marked: ["rest"],
    });
  });

  test("keeps the first part of a phrase that is spread too far", () => {
    const text = `She picked ${"very ".repeat(100)}carefully up`;

    expect(shorten(text, ["picked", "up"], 30).marked).toEqual(["picked"]);
  });

  test("shortens text without spaces", () => {
    const { text, marked } = shorten(
      `${"あ".repeat(300)}切符${"い".repeat(300)}`,
      ["切符"],
      20,
    );

    expect(marked).toEqual(["切符"]);
    expect(text.length).toBeLessThanOrEqual(24);
  });
});
