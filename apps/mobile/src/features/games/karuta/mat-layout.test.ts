import { findCard, layOutMat } from "./mat-layout";

const ME = 1;
const YUKI = 2;
const SIZE = { width: 360, height: 620, stripHeight: 128 };

const deal = (mine: number, theirs: number) => [
  ...Array.from({ length: mine }, (_, slot) => ({
    id: slot,
    ownerId: ME,
    slot,
  })),
  ...Array.from({ length: theirs }, (_, slot) => ({
    id: mine + slot,
    ownerId: YUKI,
    slot,
  })),
];

it.each([
  [8, 8, 360, 620],
  [4, 12, 360, 620],
  [15, 1, 320, 430],
  [11, 5, 300, 380],
])(
  "keeps %s and %s cards apart and off the strip on %sx%s",
  (mine, theirs, width, height) => {
    const cards = deal(mine, theirs);
    const { spots, strip } = layOutMat(cards, ME, { ...SIZE, width, height });
    const boxes = cards.map(({ id, ownerId }) => ({
      ownerId,
      ...spots.get(id)!,
    }));
    for (const [index, a] of boxes.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width).toBeLessThanOrEqual(width);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.y + a.height).toBeLessThanOrEqual(height);
      expect(a.width).toBeGreaterThanOrEqual(44);
      if (a.ownerId === ME) {
        expect(a.y).toBeGreaterThanOrEqual(strip.top + strip.height);
      } else {
        expect(a.y + a.height).toBeLessThanOrEqual(strip.top);
      }
      for (const b of boxes.slice(index + 1)) {
        const isApart =
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y;
        expect(isApart).toBe(true);
      }
    }
  },
);

it("finds the card under a finger", () => {
  const cards = deal(8, 8);
  const { spots, strip } = layOutMat(cards, ME, SIZE);
  const list = cards.map(({ id }) => ({ id, spot: spots.get(id)! }));
  const spot = spots.get(3)!;
  expect(findCard(list, spot.x + 5, spot.y + 5)).toBe(3);
  expect(findCard(list, 100, strip.top + 60)).toBeNull();
});
