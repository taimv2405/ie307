import type { AvatarFrameId } from "@ie307/contracts";

import type { FrameArt } from "./frame-art";

// Positions are clock angles in degrees, 0 at the top. Sizes are measured
// against an avatar that is 100 wide.

type Colors = readonly [string, string, ...string[]];

/** Won on the climb; each of them only fits the frame that it was made for. */
type ClimbRing =
  "crust" | "porthole" | "dragon" | "catfish" | "roots" | "rails";

export type FrameRing = {
  kind:
    | "band"
    | "beads"
    | "petals"
    | "rope"
    | "waves"
    | "leaves"
    | "rays"
    | "neon"
    | ClimbRing;
  /** Runs from the top left to the bottom right. */
  colors: Colors;
};

export type FrameOrnament = {
  art: FrameArt;
  angle: number;
  size: number;
  /** Distance from the middle; the avatar's own edge is at 50. */
  reach?: number;
  tilt?: number;
};

export type FrameExtra = "catEars" | "bunnyEars" | "pandaEars" | "paperStrips";

export type AvatarFrame = {
  ring: FrameRing;
  ornaments: readonly FrameOrnament[];
  extra?: FrameExtra;
  /** What moves where the frame is shown large. Ornaments sway by default. */
  motion?: "spinRing" | "orbit" | "quake";
  /** How long the ring takes to go around once, in seconds. */
  turn?: number;
  /** Has a layer of its own between the ring and the ornaments. */
  mover?: "train" | "lights";
};

const put = (
  art: FrameArt,
  angle: number,
  size: number,
  more?: Pick<FrameOrnament, "reach" | "tilt">,
): FrameOrnament => ({ art, angle, size, ...more });

const PASTEL_RAINBOW: Colors = [
  "#ff6b6b",
  "#ffc145",
  "#5fd38d",
  "#45b5f5",
  "#a77bf3",
];

export const FRAMES: Record<AvatarFrameId, AvatarFrame> = {
  sakura: {
    ring: { kind: "band", colors: ["#ffd3e2", "#ff8db4", "#ef5f93"] },
    ornaments: [
      put("cherryBlossom", 218, 42),
      put("cherryBlossom", 252, 26, { tilt: 30 }),
      put("cherryBlossom", 188, 24, { tilt: -20 }),
      put("cherryBlossom", 40, 30, { tilt: 15 }),
      put("cherryBlossom", 66, 18, { tilt: 40 }),
    ],
  },
  torii: {
    ring: { kind: "band", colors: ["#ff8a5c", "#e5432b", "#b3261e"] },
    ornaments: [
      put("shintoShrine", 0, 50, { reach: 58 }),
      put("cherryBlossom", 212, 26),
      put("cherryBlossom", 148, 26, { tilt: 25 }),
    ],
  },
  matsuri: {
    ring: { kind: "beads", colors: ["#ffd166", "#f25c3b", "#c81d25"] },
    ornaments: [
      put("redPaperLantern", 128, 40),
      put("redPaperLantern", 232, 40),
      put("redPaperLantern", 180, 30, { reach: 56 }),
    ],
  },
  koinobori: {
    ring: { kind: "waves", colors: ["#bfe6ff", "#4aa8f0"] },
    ornaments: [put("carpStreamer", 46, 50), put("cloud", 228, 36)],
  },
  fuji: {
    ring: { kind: "band", colors: ["#ffd9c2", "#8fb8f6", "#4f6fd0"] },
    ornaments: [
      put("mountFuji", 180, 60, { reach: 46 }),
      put("cloud", 236, 30),
      put("cherryBlossom", 42, 26),
    ],
  },
  momiji: {
    ring: { kind: "band", colors: ["#ffc34d", "#f2762e", "#c92f2f"] },
    ornaments: [
      put("mapleLeaf", 220, 42, { tilt: -25 }),
      put("mapleLeaf", 252, 26, { tilt: 30 }),
      put("mapleLeaf", 44, 32, { tilt: 35 }),
      put("mapleLeaf", 16, 20, { tilt: -10 }),
      put("mapleLeaf", 170, 20, { tilt: 60 }),
    ],
  },
  tsukimi: {
    ring: { kind: "band", colors: ["#8d7ce0", "#4a4692", "#2a2a63"] },
    ornaments: [
      put("fullMoon", 42, 42),
      put("rabbitFace", 222, 42),
      put("dango", 172, 28),
    ],
  },
  tanabata: {
    ring: { kind: "beads", colors: ["#9be36b", "#39b38a", "#6f63d9"] },
    ornaments: [
      put("tanabataTree", 226, 52),
      put("star", 34, 28, { tilt: 12 }),
      put("star", 60, 17, { tilt: -10 }),
      put("sparkles", 324, 22),
    ],
  },
  furin: {
    ring: { kind: "band", colors: ["#d5f4ff", "#7fd0ee", "#4b9fd8"] },
    ornaments: [put("windChime", 48, 52), put("hibiscus", 222, 32)],
  },
  kadomatsu: {
    ring: { kind: "rope", colors: ["#e5484d", "#fff4e0"] },
    ornaments: [
      put("pineDecoration", 222, 44),
      put("pineDecoration", 138, 44),
      put("foldingHandFan", 0, 30, { reach: 56 }),
    ],
  },
  seigaiha: {
    ring: { kind: "waves", colors: ["#7cc7f5", "#1f5fbf"] },
    ornaments: [put("waterWave", 222, 46), put("tropicalFish", 46, 34)],
  },
  shimenawa: {
    ring: { kind: "rope", colors: ["#e9c98a", "#c79a4b"] },
    ornaments: [],
    extra: "paperStrips",
  },
  sensu: {
    ring: { kind: "band", colors: ["#ffd76a", "#f2994a", "#d7263d"] },
    ornaments: [
      put("foldingHandFan", 226, 50),
      put("foldingHandFan", 46, 30, { tilt: 20 }),
    ],
  },
  onsen: {
    ring: { kind: "rope", colors: ["#c98d5a", "#8a5a36"] },
    ornaments: [
      put("hotSprings", 0, 38, { reach: 56 }),
      put("teacupWithoutHandle", 218, 36),
    ],
  },
  hanamaru: {
    ring: { kind: "petals", colors: ["#ff9db5", "#f0567d"] },
    ornaments: [put("whiteFlower", 138, 48)],
  },
  kitsune: {
    ring: { kind: "band", colors: ["#ffd08a", "#ff8f3d", "#d9480f"] },
    ornaments: [
      put("fox", 140, 46),
      put("fire", 226, 28),
      put("fire", 252, 20),
      put("fire", 40, 24),
    ],
  },
  dragon: {
    ring: { kind: "rays", colors: ["#5eead4", "#0f9488"] },
    ornaments: [put("dragonFace", 318, 52), put("fire", 140, 30)],
  },
  crown: {
    ring: { kind: "band", colors: ["#fff0b3", "#f5b82e", "#c97f0a"] },
    ornaments: [
      put("crown", 0, 52, { reach: 62 }),
      put("gemStone", 180, 22, { reach: 53 }),
    ],
  },
  laurel: {
    ring: { kind: "leaves", colors: ["#ffe08a", "#d9981e"] },
    ornaments: [put("star", 0, 24, { reach: 57 })],
  },
  champion: {
    ring: { kind: "leaves", colors: ["#8fdc7a", "#2f9e5b"] },
    ornaments: [
      put("trophy", 180, 40, { reach: 55 }),
      put("medal", 0, 26, { reach: 57 }),
    ],
  },
  gems: {
    ring: { kind: "beads", colors: ["#b9ecff", "#4fb8f5", "#3b6fe0"] },
    ornaments: [
      put("gemStone", 0, 36, { reach: 56 }),
      put("gemStone", 128, 24),
      put("gemStone", 232, 24),
    ],
  },
  flame: {
    ring: { kind: "rays", colors: ["#ffc533", "#f04a23"] },
    ornaments: [
      put("fire", 180, 40, { reach: 55 }),
      put("fire", 146, 28),
      put("fire", 214, 28),
    ],
  },
  storm: {
    ring: { kind: "neon", colors: ["#ffe14d", "#8b5cf6"] },
    ornaments: [
      put("highVoltage", 48, 40),
      put("cloud", 318, 40),
      put("highVoltage", 226, 28),
    ],
  },
  galaxy: {
    ring: { kind: "band", colors: ["#22d3ee", "#7c3aed", "#1e1b4b"] },
    ornaments: [
      put("ringedPlanet", 42, 46),
      put("rocket", 226, 42),
      put("sparkles", 140, 22),
      put("star", 306, 16),
    ],
  },
  stars: {
    ring: { kind: "band", colors: ["#fff3b0", "#ffc94a", "#f59e0b"] },
    ornaments: [
      put("glowingStar", 45, 38),
      put("star", 135, 24, { tilt: 15 }),
      put("glowingStar", 225, 38),
      put("star", 315, 24, { tilt: -15 }),
    ],
    motion: "orbit",
  },
  aurora: {
    ring: { kind: "band", colors: ["#34f5c5", "#4f8dff", "#c264ff"] },
    ornaments: [],
    motion: "spinRing",
  },
  neon: {
    ring: { kind: "neon", colors: ["#ff4fd8", "#22d3ee"] },
    ornaments: [],
    motion: "spinRing",
  },
  sunset: {
    ring: { kind: "band", colors: ["#ffd36e", "#ff6f61", "#7b4fd0"] },
    ornaments: [],
    motion: "spinRing",
  },
  snow: {
    ring: { kind: "beads", colors: ["#f2fbff", "#a9dcfb", "#5fa8e8"] },
    ornaments: [
      put("snowflake", 45, 36),
      put("snowflake", 165, 26, { tilt: 20 }),
      put("snowflake", 225, 36, { tilt: 10 }),
      put("snowflake", 290, 22),
    ],
    motion: "orbit",
  },
  christmas: {
    ring: { kind: "rope", colors: ["#e63946", "#ffffff"] },
    ornaments: [
      put("christmasTree", 222, 48),
      put("wrappedGift", 142, 36),
      put("bell", 0, 32, { reach: 56 }),
    ],
  },
  hearts: {
    ring: { kind: "band", colors: ["#ffd6e7", "#ff7eb0", "#ee3d6f"] },
    ornaments: [
      put("pinkHeart", 44, 36, { tilt: 14 }),
      put("redHeart", 218, 34, { tilt: -14 }),
      put("pinkHeart", 246, 20, { tilt: 18 }),
      put("redHeart", 18, 18, { tilt: -10 }),
    ],
  },
  butterflies: {
    ring: { kind: "leaves", colors: ["#a7e8bd", "#3fae8f"] },
    ornaments: [
      put("butterfly", 44, 42, { tilt: 20 }),
      put("butterfly", 224, 32, { tilt: -20 }),
      put("tulip", 160, 28),
    ],
  },
  sunflowers: {
    ring: { kind: "petals", colors: ["#ffd84d", "#f59f1a"] },
    ornaments: [
      put("sunflower", 220, 48),
      put("sunflower", 146, 32, { tilt: 12 }),
      put("sunflower", 44, 28, { tilt: 20 }),
    ],
  },
  hibiscus: {
    ring: { kind: "band", colors: ["#ffe45e", "#ff7a8a", "#d6336c"] },
    ornaments: [
      put("hibiscus", 220, 46),
      put("hibiscus", 46, 32, { tilt: 40 }),
      put("hibiscus", 252, 24, { tilt: 60 }),
    ],
  },
  lotus: {
    ring: { kind: "petals", colors: ["#ffc2dc", "#d65db1"] },
    ornaments: [put("lotus", 180, 48, { reach: 53 })],
  },
  clover: {
    ring: { kind: "leaves", colors: ["#a8e063", "#3f9b3a"] },
    ornaments: [
      put("fourLeafClover", 44, 38, { tilt: 15 }),
      put("fourLeafClover", 220, 32, { tilt: -15 }),
    ],
  },
  rainbow: {
    ring: { kind: "band", colors: PASTEL_RAINBOW },
    ornaments: [
      put("rainbow", 45, 46),
      put("cloud", 222, 42),
      put("cloud", 158, 26),
    ],
  },
  sushi: {
    ring: { kind: "rope", colors: ["#2f4538", "#4d6b57"] },
    ornaments: [
      put("sushi", 222, 46),
      put("riceBall", 140, 36),
      put("sushi", 44, 26, { tilt: 20 }),
    ],
  },
  cafe: {
    ring: { kind: "band", colors: ["#f3d9b8", "#c48a5a", "#7b4a2d"] },
    ornaments: [
      put("bubbleTea", 46, 48, { tilt: 10 }),
      put("strawberry", 220, 32, { tilt: -12 }),
    ],
  },
  cat: {
    ring: { kind: "band", colors: ["#ffd58a", "#ffab4a", "#e07b1f"] },
    ornaments: [put("pawPrints", 222, 36), put("pawPrints", 142, 26)],
    extra: "catEars",
  },
  panda: {
    ring: { kind: "band", colors: ["#f4f5f7", "#9aa1ad", "#23262d"] },
    ornaments: [put("panda", 140, 40), put("herb", 224, 36)],
    extra: "pandaEars",
  },
  bunny: {
    ring: { kind: "band", colors: ["#ffffff", "#ffd9e6", "#ff9fbe"] },
    ornaments: [
      put("pinkHeart", 142, 26, { tilt: 12 }),
      put("strawberry", 222, 30, { tilt: -12 }),
    ],
    extra: "bunnyEars",
  },
  music: {
    ring: { kind: "band", colors: ["#c9ccd6", "#8b90a0", "#4b5162"] },
    ornaments: [
      put("headphone", 0, 128, { reach: 5 }),
      put("musicalNotes", 146, 30),
    ],
  },
  gamer: {
    ring: { kind: "neon", colors: ["#7c5cff", "#ff4fa3"] },
    ornaments: [
      put("videoGame", 180, 48, { reach: 53 }),
      put("highVoltage", 45, 28),
      put("star", 315, 22, { tilt: -12 }),
    ],
  },
  bookworm: {
    ring: { kind: "band", colors: ["#a5d8ff", "#6c8cff", "#8a5cf0"] },
    ornaments: [
      put("books", 222, 44),
      put("openBook", 140, 38),
      put("sparkles", 44, 28),
    ],
  },
  ghost: {
    ring: { kind: "beads", colors: ["#c9b8ff", "#7c5ce0", "#352a6e"] },
    ornaments: [
      put("ghost", 44, 44, { tilt: 10 }),
      put("crescentMoon", 226, 38),
      put("star", 260, 16),
    ],
  },
  jellyfish: {
    ring: { kind: "neon", colors: ["#6ff0ff", "#7a5cff"] },
    ornaments: [
      put("jellyfish", 316, 50, { tilt: -14 }),
      put("jellyfish", 138, 28, { tilt: 12 }),
      put("bubbles", 48, 30),
      put("bubbles", 226, 18, { tilt: 40 }),
    ],
  },
  volcano: {
    ring: { kind: "crust", colors: ["#7d3c58", "#3d2140", "#24142f"] },
    ornaments: [
      put("volcano", 180, 56, { reach: 50 }),
      put("fire", 236, 22, { reach: 57 }),
      put("fire", 124, 22, { reach: 57 }),
    ],
  },
  diver: {
    ring: { kind: "porthole", colors: ["#ffe2a0", "#dba045", "#9a641f"] },
    ornaments: [
      put("divingMask", 222, 42, { reach: 54 }),
      put("bubbles", 38, 34, { reach: 58 }),
      put("tropicalFish", 142, 26, { reach: 58 }),
    ],
  },
  ryujin: {
    ring: { kind: "dragon", colors: ["#46b8a4", "#2f8f83", "#1c6f69"] },
    ornaments: [],
    motion: "spinRing",
    turn: 16,
  },
  namazu: {
    ring: { kind: "catfish", colors: ["#7b6790", "#3d2f52"] },
    ornaments: [],
    motion: "quake",
  },
  nenokuni: {
    ring: { kind: "roots", colors: ["#b98a5c", "#5a4038"] },
    ornaments: [
      put("seedling", 0, 36, { reach: 65 }),
      put("mushroom", 216, 38),
      put("mushroom", 240, 24, { reach: 56, tilt: -16 }),
      put("mushroom", 162, 22, { reach: 56, tilt: 12 }),
    ],
    mover: "lights",
  },
  densha: {
    ring: { kind: "rails", colors: ["#eef2f8", "#8d97ab"] },
    ornaments: [
      put("coral", 196, 46, { reach: 56 }),
      put("jellyfish", 288, 24, { reach: 60, tilt: -10 }),
    ],
    mover: "train",
  },
};
