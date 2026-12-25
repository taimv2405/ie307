export const MAP_WIDTH = 360;
export const MAP_HEIGHT = 400;
export const PLACE_SIZE = 36;
export const HOME = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 - 4 };

type RingShape = {
  rx: number;
  ry: number;
  degrees: readonly [number, number, number, number];
};

export const RING_SHAPES: Record<number, RingShape> = {
  1: { rx: 62, ry: 64, degrees: [16, 99, 193, 295] },
  2: { rx: 92, ry: 99, degrees: [51, 154, 251, 336] },
  3: { rx: 122, ry: 131, degrees: [19, 106, 216, 296] },
  4: { rx: 146, ry: 156, degrees: [74, 166, 237, 356] },
  5: { rx: 158, ry: 172, degrees: [43, 130, 193, 316] },
};

export function getSpot(ring: number, index: number) {
  const { rx, ry, degrees } = RING_SHAPES[ring];
  const angle = (degrees[index % degrees.length] * Math.PI) / 180;
  return {
    x: HOME.x + rx * Math.cos(angle),
    y: HOME.y + ry * Math.sin(angle),
  };
}
