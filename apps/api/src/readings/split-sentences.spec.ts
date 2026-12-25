import { splitSentences } from "./split-sentences.js";

describe("splitSentences", () => {
  it("splits basic English sentences ending with ., ?, and !", () => {
    const input = "Hello there! How are you doing? I am learning English.";

    expect(splitSentences(input)).toEqual([
      "Hello there!",
      "How are you doing?",
      "I am learning English.",
    ]);
  });

  it("preserves common abbreviations and decimal numbers", () => {
    const input = "Dr. Smith measured 3.14 meters today. Mr. Lee agreed.";

    expect(splitSentences(input)).toEqual([
      "Dr. Smith measured 3.14 meters today.",
      "Mr. Lee agreed.",
    ]);
  });

  it("joins OCR hyphenated words split across lines", () => {
    const input = "She was under-\nstanding the infor-\nmation quickly.";

    expect(splitSentences(input)).toEqual([
      "She was understanding the information quickly.",
    ]);
  });

  it("collapses single line breaks and extra spaces inside a paragraph", () => {
    const input = "The quick brown\nfox   jumps over\r\nthe lazy dog.";

    expect(splitSentences(input)).toEqual([
      "The quick brown fox jumps over the lazy dog.",
    ]);
  });

  it("keeps paragraphs separated by blank lines as distinct sentences", () => {
    const input =
      "Chapter One\n\nIt was a bright cold day in April.\n\nThe clocks struck thirteen.";

    expect(splitSentences(input)).toEqual([
      "Chapter One",
      "It was a bright cold day in April.",
      "The clocks struck thirteen.",
    ]);
  });

  it("returns an empty array for empty or whitespace-only input", () => {
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("   \n\t\r\n  ")).toEqual([]);
  });
});
