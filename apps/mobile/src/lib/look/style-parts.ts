import {
  DRAWING_STYLE_GROUPS,
  type Drawing,
  type DrawingStyle,
  type DrawingStyleGroup,
} from "@ie307/contracts";

import type { LoadedStyle } from "./draw";

/**
 * The parts worth choosing by hand, in the order the studio shows them.
 * Patterns are built from dozens of unnamed pieces; those come from the seed.
 */
export const PART_NAMES = [
  "hair",
  "frontHair",
  "rearHair",
  "top",
  "tops",
  "head",
  "face",
  "expression",
  "mood",
  "eyes",
  "eyebrows",
  "brows",
  "mouth",
  "nose",
  "muzzle",
  "ears",
  "cheeks",
  "blush",
  "freckles",
  "beard",
  "facialHair",
  "mustache",
  "sideburns",
  "glasses",
  "hat",
  "headwear",
  "accessories",
  "hairAccessories",
  "earrings",
  "hearingAid",
  "mask",
  "clothes",
  "clothing",
  "outfit",
  "clothesGraphic",
  "gesture",
  "bust",
  "details",
  "body",
  "chest",
  "sides",
  "texture",
  "pattern",
  "blaze",
  "tuft",
  "tail",
  "collar",
  "toy",
  "scene",
  "confetti",
  "plant",
  "pot",
  "icon",
] as const;
export type PartName = (typeof PART_NAMES)[number];

export const COLOR_NAMES = [
  "skin",
  "base",
  "fur",
  "body",
  "hair",
  "hat",
  "headwear",
  "eyes",
  "eyebrows",
  "mouth",
  "lips",
  "nose",
  "blush",
  "freckles",
  "facialHair",
  "glasses",
  "eyepatch",
  "earrings",
  "earring",
  "accessories",
  "hairAccessories",
  "clothes",
  "clothing",
  "shirt",
  "jacket",
  "top",
  "pants",
  "shoes",
  "collar",
  "plant",
  "pot",
  "accent",
  "shape",
  "wave",
  "stripe",
  "blob",
  "row",
  "icon",
  "planet",
  "ring",
  "text",
  "background",
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

/** Offered where a style has few background colors of its own. */
const BACKGROUNDS = [
  "#ffd5dc",
  "#ffdfbf",
  "#fff3bf",
  "#d3f9d8",
  "#c0ebff",
  "#d0bfff",
  "#ffffff",
  "#1f2937",
];
const MIN_BACKGROUNDS = 4;
const HEX = /^#[0-9a-f]{6}$/i;

export type StylePart = {
  name: PartName;
  /** Null stands for leaving the part out. */
  variants: (string | null)[];
};
export type StyleColor = { name: ColorName; values: string[] };

export function listParts({ definition }: LoadedStyle): StylePart[] {
  return PART_NAMES.flatMap((name) => {
    const part = definition.components[name];
    if (!part?.variants) return [];
    const isOptional = (part.probability ?? 100) < 100;
    const variants = Object.keys(part.variants);
    const choices = isOptional ? [null, ...variants] : variants;
    return choices.length > 1 ? [{ name, variants: choices }] : [];
  });
}

export function listColors({ definition }: LoadedStyle): StyleColor[] {
  return COLOR_NAMES.flatMap((name) => {
    const own = (definition.colors[name]?.values ?? []).filter((value) =>
      HEX.test(value),
    );
    const values =
      name === "background" && own.length < MIN_BACKGROUNDS
        ? [...new Set([...own, ...BACKGROUNDS])]
        : own;
    return values.length > 1 ? [{ name, values }] : [];
  });
}

export function getStyleGroup(style: DrawingStyle): DrawingStyleGroup {
  const groups = Object.keys(DRAWING_STYLE_GROUPS) as DrawingStyleGroup[];
  return (
    groups.find((group) =>
      (DRAWING_STYLE_GROUPS[group] as readonly string[]).includes(style),
    ) ?? "people"
  );
}

/** "pixel-art" is shown as "Pixel Art", the name DiceBear gives it. */
export function getStyleName(style: DrawingStyle) {
  return style
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ")
    .replace(" 3d", " 3D");
}

export function makeSeed() {
  return Math.random().toString(36).slice(2, 10) || "seed";
}

export function makeDrawing(style: DrawingStyle, seed = makeSeed()): Drawing {
  return { style, seed, parts: {}, colors: {} };
}
