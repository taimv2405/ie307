// Checks the styles as well, which the app does not.
import { Avatar, Style } from "@dicebear/core";
import {
  AVATAR_FRAMES,
  type Drawing,
  DRAWING_STYLES,
  type DrawingStyle,
  drawingSchema,
} from "@ie307/contracts";

import { FRAMES } from "@/components/look/frames";
import en from "@/lib/i18n/locales/en/translation.json";
import vi from "@/lib/i18n/locales/vi/translation.json";

import { definitionSchema, drawSvg, type LoadedStyle } from "./draw";
import {
  COLOR_NAMES,
  getStyleName,
  listColors,
  listParts,
  makeDrawing,
  PART_NAMES,
} from "./style-parts";

function readStyle(name: DrawingStyle): LoadedStyle {
  const file: unknown = jest.requireActual(`@dicebear/styles/${name}.json`);
  return {
    style: new Style(file as ConstructorParameters<typeof Style>[0]),
    definition: definitionSchema.parse(file),
  };
}

describe("frames", () => {
  it.each([
    ["en", en],
    ["vi", vi],
  ])("has a design and a name in %s for every frame", (_, texts) => {
    expect(Object.keys(FRAMES).sort()).toEqual([...AVATAR_FRAMES].sort());
    expect(Object.keys(texts.look.frames).sort()).toEqual(
      [...AVATAR_FRAMES].sort(),
    );
  });
});

describe("drawing styles", () => {
  it.each([
    ["en", en],
    ["vi", vi],
  ])("names every part and color in %s", (_, texts) => {
    expect(Object.keys(texts.look.parts).sort()).toEqual(
      [...PART_NAMES].sort(),
    );
    expect(Object.keys(texts.look.colors).sort()).toEqual(
      [...COLOR_NAMES].sort(),
    );
  });

  it.each(DRAWING_STYLES)("draws %s with every kind of choice", (name) => {
    const loaded = readStyle(name);
    const drawing: Drawing = {
      ...makeDrawing(name, "test"),
      parts: Object.fromEntries(
        listParts(loaded).map((part) => [part.name, part.variants[0]]),
      ),
      colors: Object.fromEntries(
        listColors(loaded).map((color) => [color.name, color.values[0]]),
      ),
    };

    // The server has to accept whatever the studio offers.
    expect(drawingSchema.parse(drawing)).toEqual(drawing);
    expect(drawSvg(loaded, drawing)).toContain("<svg");
  });

  it("offers leaving out only the parts that are optional", () => {
    const parts = listParts(readStyle("jonna"));
    const hasNone = (name: string) =>
      parts.find((part) => part.name === name)?.variants.includes(null);
    expect(hasNone("facialHair")).toBe(true);
    expect(hasNone("eyes")).toBe(false);
  });

  it("falls back to the seed when a picked part no longer exists", () => {
    const loaded = readStyle("jonna");
    const drawing: Drawing = {
      ...makeDrawing("jonna", "old"),
      parts: { hair: "removedHair", removedPart: "round", removedToo: null },
      colors: { removedColor: "#ffffff" },
    };
    const bySeed = new Avatar(loaded.style, { seed: "old" }).toString();
    // Not toBe: a failure would print both pictures.
    expect(drawSvg(loaded, drawing) === bySeed).toBe(true);
  });

  it("writes style names the way DiceBear does", () => {
    expect(getStyleName("pixel-art")).toBe("Pixel Art");
  });
});
