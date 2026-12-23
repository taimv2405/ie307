import type { TextSpan } from "./types";

export type TextSegment = {
  start: number;
  text: string;
  highlighted: boolean;
};

export function toSegments(text: string, spans: TextSpan[]): TextSegment[] {
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const { start, end } of [...spans].sort((a, b) => a.start - b.start)) {
    if (start > cursor) {
      segments.push({
        start: cursor,
        text: text.slice(cursor, start),
        highlighted: false,
      });
    }
    segments.push({ start, text: text.slice(start, end), highlighted: true });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({
      start: cursor,
      text: text.slice(cursor),
      highlighted: false,
    });
  }

  return segments;
}
