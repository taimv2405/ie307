import type { TextSpan } from "@/lib/learning/types";

const ELLIPSIS = "…";

export function shortenSentence(
  text: string,
  spans: TextSpan[],
  maxLength: number,
): { text: string; spans: TextSpan[] } {
  if (text.length <= maxLength) {
    return { text, spans };
  }
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const first = sorted.at(0) ?? { start: 0, end: 0 };
  const lastEnd = sorted.at(-1)?.end ?? 0;
  const focusEnd = lastEnd - first.start <= maxLength ? lastEnd : first.end;

  const room = Math.max(0, maxLength - (focusEnd - first.start));
  const textAfter = text.length - focusEnd;
  const before = Math.min(
    first.start,
    Math.max(Math.floor(room / 2), room - textAfter),
  );
  let start = first.start - before;
  let end = Math.min(text.length, focusEnd + room - before);

  if (start > 0) {
    const space = text.indexOf(" ", start - 1);
    start = space === -1 || space >= first.start ? start : space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    end = space < focusEnd ? end : space;
  }

  const prefix = start > 0 ? `${ELLIPSIS} ` : "";
  const suffix = end < text.length ? ` ${ELLIPSIS}` : "";
  return {
    text: prefix + text.slice(start, end) + suffix,
    spans: sorted
      .filter((span) => span.start >= start && span.end <= end)
      .map((span) => ({
        start: span.start - start + prefix.length,
        end: span.end - start + prefix.length,
      })),
  };
}
