import { z } from "zod";

import { nameCardSchema, profileSeasonSchema } from "./name-card.js";

/** Every DiceBear style, in the order the look studio offers them. */
export const DRAWING_STYLE_GROUPS = {
  people: [
    "jonna",
    "jonna-kids",
    "lorelei",
    "notionists",
    "open-peeps",
    "adventurer",
    "avataaars",
    "micah",
    "personas",
    "toon-head",
    "big-smile",
    "big-ears",
    "miniavs",
    "croodles",
    "dylan",
    "pixel-art",
    "voxel-art",
    "glyphs",
    "shadows",
  ],
  creatures: [
    "bears",
    "cats",
    "dogs",
    "critters",
    "sprouts",
    "clay",
    "bottts",
    "voxel-bot",
    "pixelbot",
    "bottts-neutral",
  ],
  faces: [
    "fun-emoji",
    "moods",
    "thumbs",
    "marbles",
    "gaze",
    "gaze-3d",
    "cutouts",
    "cameo",
    "shape-face",
    "line-face",
    "initial-face",
    "adventurer-neutral",
    "avataaars-neutral",
    "big-ears-neutral",
    "croodles-neutral",
    "lorelei-neutral",
    "notionists-neutral",
    "pixel-art-neutral",
  ],
  patterns: [
    "landscape",
    "waves",
    "planets",
    "constellation",
    "skyline",
    "shapes",
    "patchwork",
    "weave",
    "loops",
    "triangles",
    "stripes",
    "blobs",
    "squircles",
    "glass",
    "disco",
    "shape-grid",
    "rings",
    "slice",
    "stack",
    "icons",
    "identicon",
    "initials",
  ],
} as const;
export type DrawingStyleGroup = keyof typeof DRAWING_STYLE_GROUPS;

export const DRAWING_STYLES = [
  ...DRAWING_STYLE_GROUPS.people,
  ...DRAWING_STYLE_GROUPS.creatures,
  ...DRAWING_STYLE_GROUPS.faces,
  ...DRAWING_STYLE_GROUPS.patterns,
] as const;
export type DrawingStyle = (typeof DRAWING_STYLES)[number];

/** Styles that still look right when cropped to a wide banner. */
export const COVER_STYLES = [
  "landscape",
  "waves",
  "constellation",
  "planets",
  "skyline",
  "patchwork",
  "weave",
  "shapes",
  "loops",
  "triangles",
  "stripes",
  "blobs",
  "squircles",
  "disco",
  "shape-grid",
  "rings",
] as const satisfies readonly DrawingStyle[];
export type CoverStyle = (typeof COVER_STYLES)[number];

export const AVATAR_FRAMES = [
  "sakura",
  "torii",
  "matsuri",
  "koinobori",
  "fuji",
  "momiji",
  "tsukimi",
  "tanabata",
  "furin",
  "kadomatsu",
  "seigaiha",
  "shimenawa",
  "sensu",
  "onsen",
  "hanamaru",
  "kitsune",
  "dragon",
  "crown",
  "laurel",
  "champion",
  "gems",
  "flame",
  "storm",
  "galaxy",
  "stars",
  "aurora",
  "neon",
  "sunset",
  "snow",
  "christmas",
  "hearts",
  "butterflies",
  "sunflowers",
  "hibiscus",
  "lotus",
  "clover",
  "rainbow",
  "sushi",
  "cafe",
  "cat",
  "panda",
  "bunny",
  "music",
  "gamer",
  "bookworm",
  "ghost",
  // Won on the climb, see `CLIMB_RULES`.
  "jellyfish",
  "volcano",
  "diver",
  "ryujin",
  "namazu",
  "nenokuni",
  "densha",
] as const;
export const avatarFrameSchema = z.enum(AVATAR_FRAMES);
export type AvatarFrameId = z.infer<typeof avatarFrameSchema>;

const MAX_PICKS = 40;
const pickNameSchema = z.string().regex(/^[a-z][A-Za-z0-9]{0,39}$/);

function hasFewKeys(picks: Record<string, unknown>) {
  return Object.keys(picks).length <= MAX_PICKS;
}

/**
 * The choices behind a drawing, never the picture itself: each device draws it
 * again from these.
 */
export const drawingSchema = z.object({
  style: z.enum(DRAWING_STYLES),
  /** Decides every part and color that was not picked by hand. */
  seed: z.string().min(1).max(40),
  /** Part name to the picked variant, or null to leave that part out. */
  parts: z.record(pickNameSchema, pickNameSchema.nullable()).refine(hasFewKeys),
  colors: z
    .record(pickNameSchema, z.string().regex(/^#[0-9a-f]{6}$/i))
    .refine(hasFewKeys),
});
export type Drawing = z.infer<typeof drawingSchema>;

const wholeLookSchema = z.object({
  /** Which picture to show; the other one is kept for later. */
  picture: z.enum(["photo", "drawing"]),
  drawing: drawingSchema.nullable(),
  frame: avatarFrameSchema.nullable(),
  cover: drawingSchema.nullable(),
  card: nameCardSchema.nullable(),
  season: profileSeasonSchema.nullable(),
});
export type ProfileLook = z.infer<typeof wholeLookSchema>;

/** Apps from before the name card leave it out, which must not clear it. */
export const profileLookSchema = wholeLookSchema.partial({
  card: true,
  season: true,
});

/** In responses, an app older than the server skips what it cannot draw. */
export const shownLookSchema = z
  .object({
    picture: z.enum(["photo", "drawing"]).catch("photo"),
    drawing: drawingSchema.nullable().catch(null),
    frame: avatarFrameSchema.nullable().catch(null),
    cover: drawingSchema.nullable().catch(null),
    card: nameCardSchema.nullable().catch(null),
    season: profileSeasonSchema.nullable().catch(null),
  })
  .nullable()
  .catch(null);
