import {
  type RallyAction,
  type RallyArrow,
  RALLY_PUPPETS,
  type RallyPuppet,
} from "@ie307/contracts";

export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Spot = Point & { width: number; height: number };

const ASPECTS: Record<RallyPuppet, number> = {
  catInBox: 1.03,
  catOnRoof: 1.03,
  bigDog: 1.12,
  smallDog: 1.12,
  redFish: 1.15,
  blueFish: 1.15,
  oni: 0.97,
};

const PLACES: Record<RallyPuppet, Point & { width: number }> = {
  catOnRoof: { x: 0.14, y: 0.2, width: 52 },
  oni: { x: 0.49, y: 0.2, width: 66 },
  bigDog: { x: 0.83, y: 0.33, width: 100 },
  redFish: { x: 0.43, y: 0.6, width: 56 },
  smallDog: { x: 0.87, y: 0.74, width: 46 },
  blueFish: { x: 0.6, y: 0.85, width: 56 },
  catInBox: { x: 0.18, y: 0.72, width: 60 },
};

const SIDE = 22;
const TOP = 18;

export function getStageScale({ width, height }: Size): number {
  return Math.min(1.3, width / 345, (height - TOP) / 270);
}

export function getSpots(size: Size): Record<RallyPuppet, Spot> {
  const scale = getStageScale(size);
  const inner = size.width - SIDE * 2;
  return Object.fromEntries(
    RALLY_PUPPETS.map((puppet) => {
      const { x, y, width } = PLACES[puppet];
      return [
        puppet,
        {
          x: SIDE + x * inner,
          y: TOP + y * (size.height - TOP),
          width: width * scale,
          height: (width * scale) / ASPECTS[puppet],
        },
      ];
    }),
  ) as Record<RallyPuppet, Spot>;
}

export function findPuppet(
  spots: Spot[],
  x: number,
  y: number,
  reach: number,
): number {
  "worklet";
  let best = -1;
  let bestDistance = Infinity;
  for (let index = 0; index < spots.length; index += 1) {
    const spot = spots[index];
    const distance = Math.hypot(x - spot.x, y - spot.y);
    const limit = Math.max(reach, spot.width / 2 + 10);
    if (distance < limit && distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  }
  return best;
}

export type Curve = { start: Point; control: Point; end: Point };

export function getCurve(from: Spot, to: Spot, size: Size): Curve {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const bend = Math.min(46, Math.max(28, length * 0.24));
  const control = {
    x: Math.min(
      size.width - 30,
      Math.max(30, (from.x + to.x) / 2 + (dy / length) * bend),
    ),
    y: Math.min(
      size.height - 30,
      Math.max(30, (from.y + to.y) / 2 - (dx / length) * bend),
    ),
  };
  const towards = (spot: Spot, gap: number): Point => {
    const x = control.x - spot.x;
    const y = control.y - spot.y;
    const distance = Math.max(1, Math.hypot(x, y));
    const away = Math.min(spot.width * 0.46 + gap, distance * 0.7);
    return {
      x: spot.x + (x / distance) * away,
      y: spot.y + (y / distance) * away,
    };
  };
  return { start: towards(from, 0), control, end: towards(to, 8) };
}

export function getPointOn({ start, control, end }: Curve, t: number): Point {
  const rest = 1 - t;
  const mix = (a: number, b: number, c: number) =>
    rest * rest * a + 2 * rest * t * b + t * t * c;
  return {
    x: mix(start.x, control.x, end.x),
    y: mix(start.y, control.y, end.y),
  };
}

const LABEL_SPOTS = [0.5, 0.36, 0.64, 0.22, 0.78, 0.1, 0.9];
const LABEL_GAP = 46;
const LABEL_ASIDE = 44;
const LABEL_ASIDE_UNDER = 130;

export function placeLabels(curves: Curve[], size: Size): Point[] {
  const placed: Point[] = [];
  for (const curve of curves) {
    let best = { x: 0, y: 0, gap: -1 };
    for (const t of LABEL_SPOTS) {
      const point = getPointOn(curve, t);
      const chordX = curve.end.x - curve.start.x;
      const chordY = curve.end.y - curve.start.y;
      const length = Math.max(1, Math.hypot(chordX, chordY));
      const aside = Math.max(0, 1 - length / LABEL_ASIDE_UNDER) * LABEL_ASIDE;
      point.x += (chordY / length) * aside;
      point.y -= (chordX / length) * aside;
      const x = Math.min(size.width - 28, Math.max(28, point.x));
      const y = Math.min(size.height - 28, Math.max(28, point.y));
      const gap = Math.min(
        LABEL_GAP,
        ...placed.map((other) => Math.hypot(x - other.x, y - other.y)),
      );
      if (gap > best.gap) best = { x, y, gap };
    }
    placed.push({ x: best.x, y: best.y });
  }
  return placed;
}

export type Pose = {
  at: number;
  x: number;
  y: number;
  scale: number;
  flip: 1 | -1;
  rotate: number;
  opacity: number;
};

export type EffectKind =
  | "hit"
  | "bubbles"
  | "dash"
  | "wake"
  | "save"
  | "crumbs"
  | "sleep"
  | "hey"
  | "order"
  | "not"
  | "count";

export type Effect = Point & {
  kind: EffectKind;
  from: number;
  to: number;
  size: number;
  text?: string;
  action?: RallyAction;
};

export type Play = {
  ms: number;
  tracks: Partial<Record<RallyPuppet, Pose[]>>;
  effects: Effect[];
};

const REST: Omit<Pose, "at"> = {
  x: 0,
  y: 0,
  scale: 1,
  flip: 1,
  rotate: 0,
  opacity: 1,
};
const RUN_MS = 480;
const BACK_MS = 380;
const TURN_MS = 90;
const HOLD_MS = 900;
const ORDER_MS = 1_250;

export type PlayStep = RallyArrow & { group: number };

export function planPlay(steps: PlayStep[], size: Size): Play {
  const spots = getSpots(size);
  const scale = getStageScale(size);
  const tracks: Partial<Record<RallyPuppet, Pose[]>> = {};
  const effects: Effect[] = [];

  function pose(
    puppet: RallyPuppet,
    at: number,
    change: Partial<Omit<Pose, "at">>,
  ) {
    const track = (tracks[puppet] ??= [{ at: 0, ...REST }]);
    const last = track[track.length - 1];
    if (at <= last.at) {
      Object.assign(last, change);
      return;
    }
    track.push({ ...last, ...change, at });
  }

  function hold(puppet: RallyPuppet, at: number) {
    pose(puppet, at, {});
  }

  function clamp(spot: Spot, x: number, y: number): Point {
    const halfX = spot.width / 2 + 6;
    const halfY = spot.height / 2 + 4;
    return {
      x: Math.min(size.width - halfX, Math.max(halfX, spot.x + x)) - spot.x,
      y: Math.min(size.height - halfY, Math.max(halfY, spot.y + y)) - spot.y,
    };
  }

  function actOut(step: PlayStep, start: number, lane: number): number {
    const { from, to, action, stamp } = step;
    const doer = spots[from];
    const target = spots[to];
    const isLeader = lane === 0;
    const side = doer.x <= target.x ? -1 : 1;
    const flip = side === -1 ? -1 : 1;
    const above = (spot: Spot) => spot.y - spot.height / 2 - 14 * scale;
    const top = (y: number) => Math.max(24, y);

    hold(from, start);
    pose(from, start + TURN_MS, { flip });
    if (isLeader) hold(to, start);

    if (action === "order") {
      effects.push({
        kind: "order",
        action: step.action,
        x: Math.min(size.width - 60, Math.max(60, doer.x)),
        y: top(above(doer) - 6),
        size: 40 * scale,
        from: start + 150,
        to: start + ORDER_MS - 50,
      });
      pose(from, start + 260, { scale: 1.16, y: -8 });
      pose(from, start + 420, { scale: 1, y: 0 });
      hold(to, start + 520);
      pose(to, start + 640, { y: -14 });
      pose(to, start + 780, { y: 0 });
      hold(from, start + ORDER_MS - 200);
      pose(from, start + ORDER_MS - 100, { flip: 1 });
      return start + ORDER_MS;
    }

    const reach =
      action === "call"
        ? (doer.x - target.x) * 0.45
        : side * (target.width / 2 + doer.width * 0.42);
    const lift =
      action === "call" ? (doer.y - target.y) * 0.45 : lane * 30 * scale;
    const near = clamp(
      doer,
      target.x + reach - doer.x,
      target.y + lift - doer.y,
    );

    if (stamp === "not") {
      const stop = { x: near.x * 0.55, y: near.y * 0.55 };
      let at = start + TURN_MS + RUN_MS;
      pose(from, at, stop);
      for (const rotate of [-14, 14, -14, 14, 0]) {
        at += 130;
        pose(from, at, { rotate });
      }
      effects.push({
        kind: "not",
        text: "ない",
        x: doer.x + stop.x,
        y: top(doer.y + stop.y - doer.height / 2 - 14),
        size: 40 * scale,
        from: start + TURN_MS + RUN_MS,
        to: at + 900,
      });
      pose(from, at + 350, { flip: flip === 1 ? -1 : 1 });
      pose(from, at + 350 + BACK_MS, { x: 0, y: 0 });
      return at + 1_000;
    }

    let at = start + TURN_MS + RUN_MS;
    if (action === "wake" && isLeader) {
      pose(to, start + 120, { rotate: 16 });
      effects.push({
        kind: "sleep",
        text: "Zzz",
        x: target.x,
        y: top(above(target)),
        size: 30 * scale,
        from: start + 60,
        to: at,
      });
    }
    pose(from, start + TURN_MS + RUN_MS / 2, {
      x: near.x / 2,
      y: near.y / 2 - 12,
      rotate: -5 * side,
    });
    pose(from, at, { x: near.x, y: near.y, rotate: 0 });

    const times = stamp;
    for (let time = 1; time <= times; time += 1) {
      at = strike(step, at, near, side, lane, times);
      if (times > 1 && isLeader) {
        effects.push({
          kind: "count",
          text: `${time}回`,
          x: Math.min(
            size.width - 30,
            Math.max(30, target.x + side * -1 * (target.width / 2 + 6)),
          ),
          y: top(target.y - target.height / 2),
          size: 34 * scale,
          from: at - 380,
          to: at + 120,
        });
      }
    }
    pose(from, at + TURN_MS, { flip: flip === 1 ? -1 : 1 });
    pose(from, at + TURN_MS + BACK_MS, { x: 0, y: 0 });
    pose(from, at + TURN_MS * 2 + BACK_MS, { flip: 1 });
    return at + TURN_MS * 2 + BACK_MS;
  }

  function strike(
    { from, to, action }: PlayStep,
    at: number,
    near: Point,
    side: number,
    lane: number,
    times: number,
  ): number {
    const target = spots[to];
    const doer = spots[from];
    const isLeader = lane === 0;
    const ms = times > 1 ? 620 : 860;
    const lunge = (when: number, distance = 12) => {
      hold(from, when);
      pose(from, when + 110, { x: near.x - side * distance, scale: 1.12 });
      pose(from, when + 240, { x: near.x, scale: 1 });
    };
    const effect = (
      kind: EffectKind,
      from_: number,
      to_: number,
      size_: number,
      x = target.x,
      y = target.y,
      text?: string,
    ) => {
      if (isLeader) {
        effects.push({
          kind,
          from: from_,
          to: to_,
          size: size_ * scale,
          x,
          y,
          text,
        });
      }
    };
    const shake = (degrees: number, from_: number) => {
      if (!isLeader) return;
      [degrees, -degrees, degrees, -degrees, 0].forEach((rotate, index) =>
        pose(to, from_ + index * 70, { rotate }),
      );
    };

    switch (action) {
      case "eat":
        if (isLeader) {
          pose(to, at, { scale: 1, opacity: 1 });
          pose(to, at + 180, { scale: 0.72 });
          pose(to, at + 320, { scale: 0.42 });
          pose(to, at + 420, { scale: 0.05, opacity: 0 });
        }
        lunge(at + 40);
        lunge(at + 300, 8);
        effect("crumbs", at + 160, at + 640, 54);
        hold(to, at + ms - 80);
        break;
      case "bite":
        lunge(at + 60, 18);
        effect("hit", at + 150, at + 560, 46);
        hold(to, at + 160);
        shake(13, at + 200);
        break;
      case "push": {
        lunge(at + 60, 26);
        if (isLeader) {
          const pushed = clamp(target, -side * 44, 0);
          hold(to, at + 140);
          pose(to, at + 330, { x: pushed.x, rotate: -side * 14 });
          pose(to, at + 460, { rotate: 0 });
          pose(to, at + ms, { x: 0 });
        }
        effect(
          "dash",
          at + 150,
          at + 480,
          36,
          target.x + side * target.width * 0.4,
          target.y + target.height * 0.3,
        );
        break;
      }
      case "save":
        effect("save", at, at + ms, 66);
        if (isLeader) {
          hold(to, at + 200);
          pose(to, at + 420, { y: -20, scale: 1.12 });
          pose(to, at + ms - 40, { y: 0, scale: 1 });
        }
        break;
      case "wake":
        lunge(at + 40, 6);
        effect(
          "wake",
          at,
          at + ms - 60,
          42,
          target.x,
          Math.max(26, target.y - target.height / 2 - 14),
        );
        if (isLeader) {
          hold(to, at + 200);
          pose(to, at + 360, { rotate: 0, y: -20 });
          pose(to, at + 520, { y: 0 });
        }
        break;
      case "call":
        lunge(at + 40, 6);
        if (times === 1 || isLeader) {
          effects.push({
            kind: "hey",
            text: "おーい！",
            x: Math.min(
              size.width - 56,
              Math.max(56, doer.x + near.x + lane * 30),
            ),
            y: Math.max(24, doer.y + near.y - doer.height / 2 - 16 - lane * 6),
            size: 30 * scale,
            from: at,
            to: at + ms - 40,
          });
        }
        if (isLeader) {
          hold(to, at + 320);
          pose(to, at + 420, { flip: doer.x < target.x ? 1 : -1, y: -12 });
          pose(to, at + 540, { y: 0 });
        }
        break;
      case "wash":
        lunge(at + 40, 8);
        effect("bubbles", at + 40, at + ms, 74);
        hold(to, at + 160);
        shake(7, at + 200);
        break;
      case "chase":
        if (isLeader) {
          const away = clamp(target, -side * 78, -10);
          const round = clamp(target, -side * 30, 34);
          hold(to, at - 160);
          pose(to, at + ms * 0.32, { ...away, flip: side === -1 ? -1 : 1 });
          pose(to, at + ms * 0.66, { ...round, flip: side === -1 ? 1 : -1 });
          pose(to, at + ms, { x: 0, y: 0 });
          pose(from, at + ms * 0.4, {
            ...clamp(doer, near.x + away.x * 0.9, near.y + away.y),
          });
          pose(from, at + ms * 0.74, {
            ...clamp(doer, near.x + round.x, near.y + round.y),
          });
          pose(from, at + ms, near);
        } else {
          pose(from, at + ms * 0.45, {
            ...clamp(doer, near.x - side * 60, near.y),
          });
          pose(from, at + ms, near);
        }
        effect(
          "dash",
          at,
          at + ms * 0.7,
          36,
          doer.x + near.x + side * doer.width * 0.4,
          doer.y + near.y + doer.height * 0.3,
        );
        break;
    }
    return at + ms;
  }

  const groups = [...new Set(steps.map(({ group }) => group))];
  let at = 200;
  for (const group of groups) {
    const together = steps.filter((step) => step.group === group);
    const isShared = together.every(({ to }) => to === together[0].to);
    if (isShared) {
      const start = at;
      at = Math.max(...together.map((step, lane) => actOut(step, start, lane)));
    } else {
      for (const step of together) at = actOut(step, at, 0);
    }
    at += 120;
  }
  const ms = Math.round(at + HOLD_MS);
  for (const track of Object.values(tracks)) {
    const last = track[track.length - 1];
    track.push({ ...last, at: ms - 260 }, { ...REST, at: ms });
  }
  return { ms, tracks, effects };
}
