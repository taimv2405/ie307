import { getBandTop, MAP_HEIGHT } from "./bands";
import { getSky, getSkyStops } from "./sky";

const SCALE = 1.2;
const TOP_INSET = 80;
const stops = getSkyStops(SCALE, TOP_INSET);

/** A height inside a floor, in pixels from the top of the map. */
function at(id: Parameters<typeof getBandTop>[0], y: number) {
  return TOP_INSET + (getBandTop(id) + y) * SCALE;
}

describe("getSkyStops", () => {
  it("covers the whole map from the top of the screen down", () => {
    expect(stops[0].y).toBe(0);
    expect(stops.at(-1)!.y).toBeCloseTo(TOP_INSET + MAP_HEIGHT * SCALE);
    const heights = stops.map(({ y }) => y);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });
});

describe("getSky", () => {
  it("has the color of the sky at that height", () => {
    expect(getSky(stops, 0).color).toBe("rgb(238, 176, 74)");
    expect(getSky(stops, -50).color).toBe("rgb(238, 176, 74)");
    expect(getSky(stops, at("moon", 0)).color).toBe("rgb(42, 42, 94)");
    expect(getSky(stops, 1e6).color).toBe("rgb(14, 47, 102)");
  });

  it("picks letters that can be read on every floor", () => {
    expect(getSky(stops, 40).ink).toBe("dark");
    expect(getSky(stops, at("moon", 100)).ink).toBe("light");
    expect(getSky(stops, at("river", 300)).ink).toBe("light");
    expect(getSky(stops, at("clouds", 400)).ink).toBe("dark");
    expect(getSky(stops, at("fuji", 200)).ink).toBe("dark");
    expect(getSky(stops, at("reef", 60)).ink).toBe("dark");
    expect(getSky(stops, at("palace", 300)).ink).toBe("light");
  });
});
