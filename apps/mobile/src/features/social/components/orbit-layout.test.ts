import { getOrbitLayout, getOrbitPoint, placeOnOrbits } from "./orbit-layout";

const STAGES = [
  [320, 120],
  [326, 150],
  [392, 170],
  [358, 260],
  [328, 330],
  [540, 420],
] as const;

describe.each(STAGES)("on a %i×%i stage", (width, height) => {
  const layout = getOrbitLayout(width, height);

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])(
    "keeps %i learners apart, off the middle, and inside",
    (count) => {
      const slots = placeOnOrbits(Math.min(count, layout.capacity));

      // The least room left over a whole turn; below zero, something overlaps.
      let toEdge = Infinity;
      let toMiddle = Infinity;
      let toOthers = Infinity;

      for (let degrees = 0; degrees < 360; degrees += 3) {
        const turned = (degrees * Math.PI) / 180;
        const spots = slots.map(({ ring, phase }) => {
          const { x, y, scale } = getOrbitPoint(layout[ring], turned + phase);
          return { x, y, radius: (layout.personSize * scale) / 2 };
        });

        for (const [index, { x, y, radius }] of spots.entries()) {
          toEdge = Math.min(
            toEdge,
            width / 2 - Math.abs(x) - radius,
            height / 2 - Math.abs(y) - radius,
          );
          toMiddle = Math.min(
            toMiddle,
            Math.hypot(x, y) - layout.meSize / 2 - radius,
          );
          for (const other of spots.slice(index + 1)) {
            toOthers = Math.min(
              toOthers,
              Math.hypot(x - other.x, y - other.y) - radius - other.radius,
            );
          }
        }
      }

      expect(toEdge).toBeGreaterThanOrEqual(0);
      expect(toMiddle).toBeGreaterThan(0);
      expect(toOthers).toBeGreaterThan(0);
    },
  );
});
