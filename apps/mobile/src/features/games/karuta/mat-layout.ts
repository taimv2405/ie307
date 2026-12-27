import type { KarutaCard } from "@ie307/contracts";

export type Spot = { x: number; y: number; width: number; height: number };
export type MatLayout = {
  spots: Map<number, Spot>;
  strip: { top: number; height: number };
};

const COLUMNS = 4;
const MIN_ROWS = 2;
const GAP = 7;
const WIDEST_CARD = 104;
const TALLEST_SHARE = 1.42;

type PlacedCard = Pick<KarutaCard, "id" | "ownerId" | "slot">;

const countRows = (cards: PlacedCard[]) =>
  Math.max(
    MIN_ROWS,
    ...cards.map(({ slot }) => Math.floor(slot / COLUMNS) + 1),
  );

export function layOutMat(
  cards: PlacedCard[],
  myUserId: number,
  size: { width: number; height: number; stripHeight: number },
): MatLayout {
  const mine = cards.filter(({ ownerId }) => ownerId === myUserId);
  const theirs = cards.filter(({ ownerId }) => ownerId !== myUserId);
  const theirRows = countRows(theirs);
  const rows = theirRows + countRows(mine);

  const free = Math.max(0, size.height - size.stripHeight);
  const cellHeight = free / rows;
  const cellWidth = size.width / COLUMNS;
  const width = Math.min(WIDEST_CARD, cellWidth - GAP);
  const height = Math.min(cellHeight - GAP, width * TALLEST_SHARE);
  const top = theirRows * cellHeight;

  const spots = new Map<number, Spot>();
  for (const { id, ownerId, slot } of cards) {
    const row = Math.floor(slot / COLUMNS);
    const column = slot % COLUMNS;
    const rowTop =
      ownerId === myUserId
        ? top + size.stripHeight + row * cellHeight
        : top - (row + 1) * cellHeight;
    spots.set(id, {
      x: column * cellWidth + (cellWidth - width) / 2,
      y: rowTop + (cellHeight - height) / 2,
      width,
      height,
    });
  }
  return { spots, strip: { top, height: size.stripHeight } };
}

export function findCard(
  spots: { id: number; spot: Spot }[],
  x: number,
  y: number,
): number | null {
  "worklet";
  for (const { id, spot } of spots) {
    const isInside =
      x >= spot.x - 3 &&
      x <= spot.x + spot.width + 3 &&
      y >= spot.y - 3 &&
      y <= spot.y + spot.height + 3;
    if (isInside) return id;
  }
  return null;
}
