export type Box = {
  /** The middle, where it would like to be. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Lets the others make room. */
  isFixed?: boolean;
};

type Area = { left: number; right: number; top: number; bottom: number };
type Spot = { x: number; y: number };

const GAP = 4;
const ROUNDS = 80;
/** How finely the area is searched for free room, in pixels. */
const STEP = 4;

/** Finds room for boxes so that none covers another, inside of the area. */
export function spreadApart(boxes: readonly Box[], area: Area): Spot[] {
  const pushed = pushApart(boxes, area);
  const isTight = pushed.some((spot, index) =>
    pushed
      .slice(0, index)
      .some((other, before) =>
        isCovering(spot, boxes[index]!, other, boxes[before]!),
      ),
  );
  // Boxes can get stuck between each other with free room right beside them.
  return isTight ? (placeOneByOne(boxes, area) ?? pushed) : pushed;
}

function isCovering(a: Spot, aSize: Box, b: Spot, bSize: Box) {
  return (
    (aSize.width + bSize.width) / 2 - Math.abs(a.x - b.x) > 1 &&
    (aSize.height + bSize.height) / 2 - Math.abs(a.y - b.y) > 1
  );
}

/** Puts each box in the closest free spot, or gives up when one has none. */
function placeOneByOne(boxes: readonly Box[], area: Area): Spot[] | null {
  const spots: Spot[] = [];
  for (const box of boxes) {
    if (box.isFixed) {
      spots.push({ x: box.x, y: box.y });
      continue;
    }
    let best: Spot | null = null;
    let shortest = Infinity;
    const right = area.right - box.width / 2;
    const bottom = area.bottom - box.height / 2;
    for (let x = area.left + box.width / 2; x <= right; x += STEP) {
      for (let y = area.top + box.height / 2; y <= bottom; y += STEP) {
        const distance = Math.hypot(x - box.x, y - box.y);
        if (distance >= shortest) continue;
        const isFree = spots.every(
          (spot, index) => !isCovering({ x, y }, box, spot, boxes[index]!),
        );
        if (!isFree) continue;
        best = { x, y };
        shortest = distance;
      }
    }
    if (!best) return null;
    spots.push(best);
  }
  return spots;
}

function pushApart(boxes: readonly Box[], area: Area): Spot[] {
  const spots = boxes.map(({ x, y }) => ({ x, y }));

  /** How far two boxes can still move away from each other. */
  function getFree(a: number, b: number, axis: "x" | "y") {
    const [low, high] = spots[a]![axis] <= spots[b]![axis] ? [a, b] : [b, a];
    const size = axis === "x" ? "width" : "height";
    const [start, end] =
      axis === "x" ? [area.left, area.right] : [area.top, area.bottom];
    const before = boxes[low]!.isFixed
      ? 0
      : spots[low]![axis] - boxes[low]![size] / 2 - start;
    const after = boxes[high]!.isFixed
      ? 0
      : end - spots[high]![axis] - boxes[high]![size] / 2;
    return Math.max(0, before) + Math.max(0, after);
  }

  for (let round = 0; round < ROUNDS; round++) {
    let hasMoved = false;
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const first = boxes[a]!;
        const second = boxes[b]!;
        const dx = spots[b]!.x - spots[a]!.x;
        const dy = spots[b]!.y - spots[a]!.y;
        const overX = (first.width + second.width) / 2 + GAP - Math.abs(dx);
        const overY = (first.height + second.height) / 2 + GAP - Math.abs(dy);
        if (overX <= 0.5 || overY <= 0.5) continue;

        hasMoved = true;
        const share = first.isFixed || second.isFixed ? 1 : 0.5;
        // Along the shorter way out, if there is room for it; on the same
        // spot, one goes to the right.
        const isSideways =
          overX <= overY
            ? getFree(a, b, "x") >= overX || getFree(a, b, "y") < overY
            : getFree(a, b, "y") < overY;
        const push = isSideways
          ? { x: overX * share * (dx < 0 ? -1 : 1), y: 0 }
          : { x: 0, y: overY * share * (dy < 0 ? -1 : 1) };
        if (!first.isFixed) {
          spots[a]!.x -= push.x;
          spots[a]!.y -= push.y;
        }
        if (!second.isFixed) {
          spots[b]!.x += push.x;
          spots[b]!.y += push.y;
        }
      }
    }
    boxes.forEach(({ width, height, isFixed }, index) => {
      if (isFixed) return;
      const spot = spots[index]!;
      spot.x = clamp(spot.x, area.left + width / 2, area.right - width / 2);
      spot.y = clamp(spot.y, area.top + height / 2, area.bottom - height / 2);
    });
    if (!hasMoved) break;
  }
  return spots;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}
