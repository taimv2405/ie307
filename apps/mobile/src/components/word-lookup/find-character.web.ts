import type { DrawnText, TapPoint } from "./find-character";

export type { DrawnText, TapPoint } from "./find-character";

/** The gap between two lines belongs to the nearest one. */
const LINE_GAP = 5;

function getCaret(x: number, y: number) {
  if ("caretPositionFromPoint" in document) {
    const caret = document.caretPositionFromPoint(x, y);
    return caret && { node: caret.offsetNode, offset: caret.offset };
  }
  // Older versions of Safari only have this one.
  const range = (document as Document).caretRangeFromPoint(x, y);
  return range && { node: range.startContainer, offset: range.startOffset };
}

function find(element: Element, x: number, y: number): number | null {
  const caret = getCaret(x, y);
  if (!(caret?.node instanceof Text) || !element.contains(caret.node)) {
    return null;
  }
  const { node, offset } = caret;
  // The caret stands between two characters, and the tap can be on either.
  for (const at of [offset, offset - 1]) {
    if (at < 0 || at >= node.length) continue;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + 1);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    const isOnLine = y >= top - LINE_GAP && y <= bottom + LINE_GAP;
    if (isOnLine && x >= left && x <= right) {
      range.setStart(element, 0);
      range.setEnd(node, at);
      return range.toString().length;
    }
  }
  return null;
}

export function findCharacter(
  { element }: DrawnText,
  { pageX, pageY }: TapPoint,
): Promise<number | null> {
  return Promise.resolve(
    element instanceof Element ? find(element, pageX, pageY) : null,
  );
}
