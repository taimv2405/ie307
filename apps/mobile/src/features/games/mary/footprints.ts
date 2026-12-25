export type Point = { x: number; y: number };
export type Footprint = Point & { angle: number };

const STRIDE = 13;
const SIDE = 3.2;
const CLEARANCE = 20;

export function getFootprints(stops: readonly Point[]): Footprint[] {
  return stops.slice(1).flatMap((to, index) => {
    const from = stops[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const walked = length - CLEARANCE * 2;
    if (walked <= 0) return [];
    const heading = Math.atan2(to.y - from.y, to.x - from.x);
    const count = Math.floor(walked / STRIDE) + 1;
    return Array.from({ length: count }, (_, step) => {
      const at =
        CLEARANCE + (walked - (count - 1) * STRIDE) / 2 + step * STRIDE;
      const side = step % 2 === 0 ? SIDE : -SIDE;
      return {
        x: from.x + Math.cos(heading) * at - Math.sin(heading) * side,
        y: from.y + Math.sin(heading) * at + Math.cos(heading) * side,
        angle: (heading * 180) / Math.PI + 90,
      };
    });
  });
}
