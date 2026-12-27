const sentenceSegmenter = new Intl.Segmenter("en", {
  granularity: "sentence",
});

const TRAILING_ABBREVIATION =
  /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|No|Fig)\.$/i;

function normalizeParagraph(paragraph: string): string {
  return paragraph
    .replace(/([A-Za-z])-\n([A-Za-z])/g, "$1$2")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitSentences(rawText: string): string[] {
  const unified = rawText.replace(/\r\n?/g, "\n").trim();
  if (!unified) {
    return [];
  }

  const paragraphs = unified
    .split(/\n{2,}/)
    .map(normalizeParagraph)
    .filter((paragraph) => paragraph.length > 0);

  const result: string[] = [];

  for (const paragraph of paragraphs) {
    const segments: string[] = [];
    for (const { segment } of sentenceSegmenter.segment(paragraph)) {
      const cleaned = segment.trim();
      if (!cleaned) {
        continue;
      }

      const prev = segments.at(-1);
      if (prev && TRAILING_ABBREVIATION.test(prev)) {
        segments[segments.length - 1] = `${prev} ${cleaned}`;
      } else {
        segments.push(cleaned);
      }
    }
    result.push(...segments);
  }

  return result;
}
