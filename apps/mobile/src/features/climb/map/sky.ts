import { BANDS, type BandId } from "./bands";

export const DARK_INK = "#172840";

/** Each one starts in the color that the one above it ends in. */
export const SKIES: Record<BandId, readonly string[]> = {
  secret: ["#eeb04a", "#a9676a", "#2a2a5e"],
  moon: ["#2a2a5e", "#151d4a", "#1a2560"],
  river: ["#1a2560", "#2c3a86", "#5a4f9f"],
  clouds: ["#5a4f9f", "#c98aa8", "#f6bd9f", "#ffe5c8", "#cfe8fa"],
  fuji: ["#cfe8fa", "#a9d8f6", "#d9effb", "#fdf0dc"],
  reef: ["#8fe3dc", "#3fb9cf", "#1a78ab"],
  palace: ["#1a78ab", "#165c9e", "#0e2f66"],
};

/** How long the shore takes to turn into the sea at the foot of Fuji. */
const SHORE_HEIGHT = 40;

export type SkyStop = { y: number; color: string };

/**
 * The colors down the whole map, with `y` in pixels. The highest sky also
 * covers `topInset`, the room behind the header.
 */
export function getSkyStops(scale: number, topInset: number): SkyStop[] {
  let top = 0;
  return BANDS.flatMap(({ id, height }) => {
    const start = top;
    top += height * scale + (id === "secret" ? topInset : 0);
    const end = id === "fuji" ? top - SHORE_HEIGHT * scale : top;
    const colors = SKIES[id];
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
