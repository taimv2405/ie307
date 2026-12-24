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

      for (let degrees = 0; degrees < 360; degrees += 3) {
        const turned = (degrees * Math.PI) / 180;
        const spots = slots.map(({ ring, phase }) => {
          const { x, y, scale } = getOrbitPoint(layout[ring], turned + phase);
          return { x, y, radius: (layout.personSize * scale) / 2 };
        });

        for (const [index, spot] of spots.entries()) {
          expect(Math.abs(spot.x) + spot.radius).toBeLessThanOrEqual(width / 2);
          expect(Math.abs(spot.y) + spot.radius).toBeLessThanOrEqual(
            height / 2,
          );
          expect(Math.hypot(spot.x, spot.y)).toBeGreaterThan(
            layout.meSize / 2 + spot.radius,
          );
          for (const other of spots.slice(index + 1)) {
            expect(
              Math.hypot(spot.x - other.x, spot.y - other.y),
            ).toBeGreaterThan(spot.radius + other.radius);
          }
        }
      }
    },
  );
});
