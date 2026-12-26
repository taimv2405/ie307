/**
 * The world as seen from far above one point (orthographic projection). A small
 * radius shows a globe; a large one shows a piece of it that looks like a map.
 */
export type Camera = {
  lat: number;
  lon: number;
  /** The globe's radius on screen, in pixels. */
  radius: number;
};

export type Place = { lat: number; lon: number };
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };

const RADIANS = Math.PI / 180;

/**
 * Where a place is, measured from the middle of the screen. `depth` is 1 right
 * below the camera, 0 at the edge of the globe, and negative on the far side.
 */
export function project(camera: Camera, { lat, lon }: Place) {
  "worklet";
  const turned = (lon - camera.lon) * RADIANS;
  const cosLat = Math.cos(lat * RADIANS);
  const sinLat = Math.sin(lat * RADIANS);
  const cosTilt = Math.cos(camera.lat * RADIANS);
  const sinTilt = Math.sin(camera.lat * RADIANS);
  const toward = cosLat * Math.cos(turned);
  return {
    x: camera.radius * cosLat * Math.sin(turned),
    y: -camera.radius * (cosTilt * sinLat - sinTilt * toward),
    depth: sinTilt * sinLat + cosTilt * toward,
  };
}

/** The place at a point of the screen, or null next to the globe. */
export function unproject(camera: Camera, { x, y }: Point): Place | null {
  const right = x / camera.radius;
  const up = -y / camera.radius;
  const flat = right * right + up * up;
  if (flat > 1) return null;
  const toward = Math.sqrt(1 - flat);
  const cosTilt = Math.cos(camera.lat * RADIANS);
  const sinTilt = Math.sin(camera.lat * RADIANS);
  const lat = Math.asin(up * cosTilt + toward * sinTilt) / RADIANS;
  const turned = Math.atan2(right, toward * cosTilt - up * sinTilt) / RADIANS;
  return { lat, lon: wrapLon(camera.lon + turned) };
}

/** The same longitude between -180 and 180. */
export function wrapLon(lon: number) {
  "worklet";
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/** The middle of places that may lie on both sides of the date line. */
export function getMiddle(places: readonly Place[]): Place {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const { lat, lon } of places) {
    x += Math.cos(lat * RADIANS) * Math.cos(lon * RADIANS);
    y += Math.cos(lat * RADIANS) * Math.sin(lon * RADIANS);
    z += Math.sin(lat * RADIANS);
  }
  return {
    lat: Math.atan2(z, Math.hypot(x, y)) / RADIANS,
    lon: Math.atan2(y, x) / RADIANS,
  };
}

/** The closest camera that has all of the places on screen. */
export function fitCamera(
  places: readonly Place[],
  { width, height }: Size,
  limits: { padding: number; minRadius: number; maxRadius: number },
): Camera {
  let camera: Camera = { ...getMiddle(places), radius: 1 };
  let spanX = 0;
  let spanY = 0;
  // Moving the camera moves the places a little, so it takes a few rounds.
  for (let round = 0; round < 4; round++) {
    const points = places.map((place) => project(camera, place));
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    spanX = right - left;
    spanY = bottom - top;
    const middle = unproject(camera, {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
    });
    if (middle) camera = { ...middle, radius: 1 };
  }
  const radius = Math.min(
    spanX > 0 ? Math.max(1, width - limits.padding * 2) / spanX : Infinity,
    spanY > 0 ? Math.max(1, height - limits.padding * 2) / spanY : Infinity,
  );
  return {
    ...camera,
    radius: Math.min(limits.maxRadius, Math.max(limits.minRadius, radius)),
  };
}

export type Flight = {
  from: Camera;
  to: Camera;
  /** How far the camera backs off on the way, as a power of e. */
  climb: number;
  /** Starts at full speed, for a globe that is already spinning. */
  isMoving: boolean;
};

export function planFlight(
  from: Camera,
  to: Camera,
  { globeRadius, width }: { globeRadius: number; width: number },
  isMoving = false,
): Flight {
  const near = project({ ...from, radius: 1 }, to);
  const angle = Math.acos(Math.min(1, Math.max(-1, near.depth)));
  const closest = Math.min(from.radius, to.radius);
  // Two far away places next to each other on a map: back off to the globe.
  const climb =
    Math.max(0, Math.log(closest / globeRadius)) *
    Math.min(1, (angle * closest) / (width * 1.5));
  return {
    from,
    to: { ...to, lon: from.lon + wrapLon(to.lon - from.lon) },
    climb,
    isMoving,
  };
}

/** Where the camera is after this part of the flight, from 0 to 1. */
export function flyTo({ from, to, climb, isMoving }: Flight, part: number) {
  "worklet";
  const rest = 1 - part;
  const eased = isMoving
    ? 1 - rest * rest * rest
    : part < 0.5
      ? 4 * part * part * part
      : 1 - 4 * rest * rest * rest;
  const start = Math.log(from.radius);
  const end = Math.log(to.radius);
  return {
    lat: from.lat + (to.lat - from.lat) * eased,
    lon: from.lon + (to.lon - from.lon) * eased,
    radius: Math.exp(
      start + (end - start) * eased - climb * Math.sin(Math.PI * eased),
    ),
  };
}

/** Maps are drawn this much larger than the screen, to hide where they end. */
export const MAP_BLEED = 1.5;

/** How much of a map drawn for `target` shows, from 0 to 1. */
export function getMapOpacity(camera: Camera, target: Camera, width: number) {
  "worklet";
  const { x, y, depth } = project(camera, target);
  if (depth <= 0) return 0;
  const closer = Math.log(camera.radius / target.radius);
  const away = Math.hypot(x, y) / width;
  const part = Math.min(
    1,
    // From further up, or from the side, its edges would come into view.
    closer < 0 ? (0.42 + closer) / 0.34 : (1.3 - closer) / 0.9,
    (0.4 - away) / 0.3,
  );
  return part <= 0 ? 0 : part * part * (3 - 2 * part);
}
