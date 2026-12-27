import {
  CLIMB_FLOORS,
  type ClimbFloor,
  HIDDEN_FLOORS,
  isHiddenFloor,
} from "@ie307/contracts";

import { getBandHeight, getBands, getBandTop } from "./bands";
import { getSky, getSkyStops } from "./sky";

const SCALE = 1.2;
const TOP_INSET = 80;
const MAP = getBands(CLIMB_FLOORS);
const stops = getSkyStops(MAP, SCALE, TOP_INSET);

/** A height inside a floor, in pixels from the top of the map. */
function at(floor: ClimbFloor | "moon", y: number) {
  const top = floor === "moon" ? getBandHeight("secret") : getBandTop(floor);
  return TOP_INSET + (top + y) * SCALE;
}

describe("getSkyStops", () => {
  it("covers the whole map from the top of the screen down", () => {
    const mapHeight = MAP.reduce((sum, { height }) => sum + height, 0);
    expect(stops[0].y).toBe(0);
    expect(stops.at(-1)!.y).toBeCloseTo(TOP_INSET + mapHeight * SCALE);
    const heights = stops.map(({ y }) => y);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it("ends in the dark below the last floor that is known", () => {
    const known = CLIMB_FLOORS.filter(
      (floor) => floor === "ship" || !isHiddenFloor(floor),
    );
    const short = getSkyStops(getBands(known), SCALE, TOP_INSET);
    expect(short.at(-1)!.y).toBeLessThan(at("volcano", 0));
    expect(getSky(short, 1e6)).toEqual({
      color: "rgb(4, 9, 25)",
      ink: "light",
    });
  });
});

describe("getSky", () => {
  it("has the color of the sky at that height", () => {
    expect(getSky(stops, 0).color).toBe("rgb(238, 176, 74)");
    expect(getSky(stops, -50).color).toBe("rgb(238, 176, 74)");
    expect(getSky(stops, at("moon", 0)).color).toBe("rgb(42, 42, 94)");
    expect(getSky(stops, at("ship", 0)).color).toBe("rgb(14, 47, 102)");
    expect(getSky(stops, 1e6).color).toBe("rgb(10, 24, 54)");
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

  it.each(HIDDEN_FLOORS)(
    "has light letters all the way through %s",
    (floor) => {
      for (let y = 0; y < getBandHeight(floor); y += 20) {
        expect(getSky(stops, at(floor, y)).ink).toBe("light");
      }
    },
  );
});
