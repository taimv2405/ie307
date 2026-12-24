/** The orbits lean a little, so they read as going around the learner. */
export const ORBIT_TILT_DEGREES = -8;
const TILT = (ORBIT_TILT_DEGREES * Math.PI) / 180;
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);

/** Learners at the front of an orbit are nearer, so they look bigger. */
const BACK_SCALE = 0.8;
const FRONT_SCALE = 1.1;

/** How far a frame may stick out, as a share of the avatar's size. */
const FRAME_ROOM = 0.62;
/** The same at the very tip of an ornament, to keep the learner's face clear. */
const FRAME_REACH = 0.8;
const MAX_HALF_WIDTH = 230;
/** Below this the orbits are too flat for many learners. */
const FLAT_STAGE_HEIGHT = 220;

export type Orbit = { rx: number; ry: number };
export type OrbitLayout = {
  meSize: number;
  personSize: number;
  /** How many learners fit without covering each other. */
  capacity: number;
  inner: Orbit;
  outer: Orbit;
};
export type OrbitSlot = { ring: "inner" | "outer"; phase: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function getOrbitLayout(width: number, height: number): OrbitLayout {
  const meSize = clamp(height * 0.3, 38, 84);
  const personSize = clamp(Math.min(height * 0.19, width * 0.11), 22, 48);
  const room = personSize * FRAME_ROOM * FRONT_SCALE;

  // Half the space the tilted outer orbit may take up, squared.
  const halfWidth = clamp(width / 2 - room, 1, MAX_HALF_WIDTH);
  const halfHeight = clamp(height / 2 - room, 1, halfWidth * 0.8);
  const [w, h, c, s] = [halfWidth ** 2, halfHeight ** 2, COS ** 2, SIN ** 2];
  const outer = {
    rx: Math.sqrt((w * c - h * s) / (c - s)),
    ry: Math.sqrt(Math.max(1, (h * c - w * s) / (c - s))),
  };

  return {
    meSize,
    personSize,
    capacity: height < FLAT_STAGE_HEIGHT ? 6 : 9,
    outer,
    inner: {
      rx: outer.rx * 0.56,
      ry: Math.max(outer.ry * 0.56, meSize / 2 + personSize * FRAME_REACH),
    },
  };
}

/**
 * Both orbits turn together and the inner learners sit in the gaps between the
 * outer ones, so nobody ever covers anyone else.
 */
export function placeOnOrbits(count: number): OrbitSlot[] {
  const innerCount = Math.floor(count / 3);
  const outerCount = count - innerCount;
  const step = (Math.PI * 2) / outerCount;

  return Array.from({ length: count }, (_, index) => {
    if (index < outerCount) return { ring: "outer", phase: index * step };
    const gap = Math.floor(((index - outerCount) * outerCount) / innerCount);
    return { ring: "inner", phase: (gap + 0.5) * step };
  });
}

/** Where someone is, from the learner in the middle, and how near they look. */
export function getOrbitPoint({ rx, ry }: Orbit, angle: number) {
  "worklet";
  const x = rx * Math.cos(angle);
  const y = ry * Math.sin(angle);
  const nearness = (Math.sin(angle) + 1) / 2;
  return {
    x: x * COS - y * SIN,
    y: x * SIN + y * COS,
    scale: BACK_SCALE + (FRONT_SCALE - BACK_SCALE) * nearness,
  };
}
