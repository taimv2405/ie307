import type { TextSpan } from "@ie307/contracts";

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
