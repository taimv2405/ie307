import type { ClimbFloor } from "@ie307/contracts";

import type { Band, BandId } from "./bands";

export const DARK_INK = "#172840";
/** Below the last floor that someone knows. */
export const DARK = "#040919";
/** The walls of the trench. At its bottom there is nothing else to see. */
export const TRENCH_ROCK = "#0d1436";

/** Each one starts in the color that the one above it ends in. */
export const SKIES: Record<Exclude<BandId, "depths">, readonly string[]> = {
  secret: ["#eeb04a", "#a9676a", "#2a2a5e"],
  moon: ["#2a2a5e", "#151d4a", "#1a2560"],
  river: ["#1a2560", "#2c3a86", "#5a4f9f"],
  clouds: ["#5a4f9f", "#c98aa8", "#f6bd9f", "#ffe5c8", "#cfe8fa"],
  fuji: ["#cfe8fa", "#a9d8f6", "#d9effb", "#fdf0dc"],
  reef: ["#8fe3dc", "#3fb9cf", "#1a78ab"],
  palace: ["#1a78ab", "#165c9e", "#0e2f66"],
  ship: [
    "#0e2f66",
    "#0f3568",
    "#0f4170",
    "#124c76",
    "#165a7c",
    "#19607f",
    "#185c7f",
  ],
  ruins: [
    "#185c7f",
    "#15557c",
    "#134c76",
    "#12436d",
    "#103a64",
    "#0e325c",
    "#0c2b57",
  ],
  deep: ["#0c2b57", "#0b2653", "#0a2351", "#0a1f4c", "#0b1b46", "#111a45"],
  volcano: [
    "#111a45",
    "#171a47",
    "#1e1b4b",
    "#2c1f4c",
    "#3e2349",
    "#472546",
    "#402348",
    "#33204a",
    "#231f4c",
  ],
  trench: [
    "#231f4c",
    "#192355",
    "#1d3168",
    "#23427a",
    "#305991",
    "#517fb4",
    "#6e9ecf",
    "#6f9fd0",
  ],
  dragon: [
    "#0f2f63",
    "#0c396b",
    "#0c4370",
    "#0b426f",
    "#0a3a6a",
    "#0e3464",
    "#132f60",
  ],
  catfish: [
    "#132f60",
    "#192f5f",
    "#20305d",
    "#2b2e58",
    "#362a52",
    "#36274b",
    "#2f2244",
    "#261f3e",
  ],
  roots: [
    "#261f3e",
    "#212642",
    "#1c324a",
    "#164051",
    "#0f4955",
    "#0e4853",
    "#0b414d",
    "#0c3a46",
    "#0c3148",
  ],
  terminus: [
    "#0c3148",
    "#0c294f",
    "#0d264d",
    "#0b2146",
    "#0b1e40",
    "#0a1b3b",
    "#0a1836",
  ],
};

/** Their sky is so bright that white letters could not be read on it. */
export const LIGHT_FLOORS: readonly ClimbFloor[] = ["clouds", "fuji", "reef"];

/** What a floor looks like at its lower edge. */
export function getLastColor(floor: ClimbFloor): string {
  return floor === "trench" ? TRENCH_ROCK : SKIES[floor].at(-1)!;
}

/** What is behind the title while a band passes below it. */
function getTitleSky(band: Band): readonly string[] {
  if (band.id === "depths") return [getLastColor(band.under), DARK];
  const colors = SKIES[band.id];
  // Its light stays in the middle, and the title stands on the walls.
  return band.id === "trench"
    ? [colors[0], colors[1], TRENCH_ROCK, TRENCH_ROCK]
    : colors;
}

/** How long the shore takes to turn into the sea at the foot of Fuji. */
const SHORE_HEIGHT = 40;

export type SkyStop = { y: number; color: string };

/**
 * The colors down the whole map, with `y` in pixels. The highest sky also
 * covers `topInset`, the room behind the header.
 */
export function getSkyStops(
  bands: readonly Band[],
  scale: number,
  topInset: number,
): SkyStop[] {
  let top = 0;
  return bands.flatMap((band) => {
    const { id, height } = band;
    const start = top;
    top += height * scale + (id === "secret" ? topInset : 0);
    const end = id === "fuji" ? top - SHORE_HEIGHT * scale : top;
    const colors = getTitleSky(band);
    return colors.map((color, index) => ({
      y: start + ((end - start) * index) / (colors.length - 1),
      color,
    }));
  });
}

type Rgb = readonly [red: number, green: number, blue: number];

function toRgb(color: string): Rgb {
  const value = parseInt(color.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function getSkyAt(stops: readonly SkyStop[], y: number): Rgb {
  const next = stops.findIndex((stop) => stop.y > y);
  if (next === 0) return toRgb(stops[0].color);
  if (next === -1) return toRgb(stops.at(-1)!.color);
  const [before, after] = [stops[next - 1], stops[next]];
  const part = (y - before.y) / (after.y - before.y);
  const to = toRgb(after.color);
  const [red, green, blue] = toRgb(before.color).map((from, index) =>
    Math.round(from + (to[index] - from) * part),
  );
  return [red, green, blue];
}

function getLuminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const part = channel / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const DARK_INK_LUMINANCE = getLuminance(toRgb(DARK_INK));

export type Ink = "light" | "dark";

/** The color of the sky at this height, and the letters that stand out on it. */
export function getSky(
  stops: readonly SkyStop[],
  y: number,
): { color: string; ink: Ink } {
  const sky = getSkyAt(stops, y);
  const luminance = getLuminance(sky) + 0.05;
  const isLightBetter =
    1.05 / luminance > luminance / (DARK_INK_LUMINANCE + 0.05);
  return {
    color: `rgb(${sky.join(", ")})`,
    ink: isLightBetter ? "light" : "dark",
  };
}
