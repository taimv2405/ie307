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

/** Turns "I [looked] it [up]" into plain text plus the bracketed spans. */
export function parseMarkedText(marked: string): {
  text: string;
  spans: TextSpan[];
} {
  const spans: TextSpan[] = [];
  let text = "";

  for (const part of marked.split(/(\[[^\]]*\])/)) {
    if (part.startsWith("[")) {
      const highlighted = part.slice(1, -1);
      spans.push({ start: text.length, end: text.length + highlighted.length });
      text += highlighted;
    } else {
      text += part;
    }
  }

  return { text, spans };
}
