import type { CardPaper } from "@ie307/contracts";

export type Shine = "soft" | "dim" | "gold" | "silver" | "rainbow";

export type Paper = {
  /** From the top left to the bottom right. */
  colors: readonly [string, string, ...string[]];
  ink: string;
  /** For small print; still easy to read. */
  softInk: string;
  /** Lines of the pattern, drawn thinly. */
  accent: string;
  accentOpacity: number;
  sealInk: string;
  /** Whether city stamps need their brighter ink. */
  isDark: boolean;
  shine: Shine;
};

const RED = "#c8321f";
const BRIGHT_RED = "#ff6a52";

const light = (
  colors: Paper["colors"],
  ink: string,
  softInk: string,
  accent: string,
  shine: Shine = "soft",
): Paper => ({
  colors,
  ink,
  softInk,
  accent,
  accentOpacity: 0.3,
  sealInk: RED,
  isDark: false,
  shine,
});

const dark = (
  colors: Paper["colors"],
  ink: string,
  softInk: string,
  accent: string,
  shine: Shine = "dim",
): Paper => ({
  colors,
  ink,
  softInk,
  accent,
  accentOpacity: 0.24,
  sealInk: BRIGHT_RED,
  isDark: true,
  shine,
});

export const PAPERS: Record<CardPaper, Paper> = {
  washi: light(["#fffaf0", "#f3e7cd"], "#2b2520", "#5f5344", "#bd9a5c"),
  sakura: light(["#fff3f7", "#ffcfde"], "#4b1c2f", "#7c3d55", "#e2779c"),
  matcha: light(["#f1f7df", "#cbdfa0"], "#24331a", "#45592f", "#7c9f42"),
  asagiri: light(["#eef8fc", "#bfdfee"], "#15323f", "#33596a", "#569dbd"),
  fuji: light(["#f6f0fe", "#d6c3f2"], "#321f4d", "#584378", "#9874d0"),
  ai: dark(["#2b4c94", "#142349"], "#f4f7ff", "#c5d4f7", "#9dbbf5"),
  sumi: dark(["#3a3734", "#141312"], "#f8e9c6", "#d3bf93", "#d6ae60"),
  kinpaku: light(
    ["#fff3c2", "#ecc65f", "#d29c34", "#f3d67e"],
    "#3a2505",
    "#573a0c",
    "#96660f",
    "gold",
  ),
  ginpaku: light(
    ["#ffffff", "#d3dae3", "#aeb9c7", "#e6ebf1"],
    "#1d2733",
    "#3c4a5b",
    "#6d7f95",
    "silver",
  ),
  holo: light(
    ["#ffd3ea", "#dcd4ff", "#c5ecff", "#d3ffe4", "#fff2bd"],
    "#2a2150",
    "#4a3f78",
    "#7f6bdb",
    "rainbow",
  ),
  // These three are won on the climb: 雲海, 天の川, 竜宮.
  unkai: light(
    ["#fff6ea", "#ffd9c4", "#d9c8ef", "#b9cdf2"],
    "#2b2549",
    "#4d4672",
    "#8f7cc4",
  ),
  amanogawa: dark(
    ["#33246f", "#6a4bab", "#22357f", "#101a45"],
    "#fdfbff",
    "#dcd6fb",
    "#d9ccff",
  ),
  ryugu: dark(
    ["#0c7f94", "#0d5a86", "#0b3365"],
    "#f3fdff",
    "#bfe8ee",
    "#8fe9dd",
  ),
  // One from every floor below: 海図, 石碑, 深海, 溶岩, 奈落, 竜鱗, 要石, 苔, 切符.
  kaizu: light(
    ["#fbefd3", "#ecd3a0", "#dcba7e"],
    "#33220c",
    "#573c19",
    "#a8763a",
  ),
  ishibumi: light(
    ["#e9f0ed", "#c3d2cd", "#a9bdb7"],
    "#172a29",
    "#2f4745",
    "#54736f",
  ),
  shinkai: dark(
    ["#0f3a75", "#0a2353", "#050f2b"],
    "#f1fbff",
    "#b5e3f3",
    "#7ce9ff",
  ),
  yogan: dark(
    ["#4a1a2e", "#2b1022", "#160813"],
    "#fff3e2",
    "#ffcfa3",
    "#ff9a5c",
    "gold",
  ),
  naraku: dark(
    ["#1b2140", "#0c1024", "#04050d"],
    "#f7f9ff",
    "#c4cee8",
    "#b9c6e6",
    "silver",
  ),
  ryurin: dark(
    ["#12625c", "#0c4b49", "#093a40", "#136353"],
    "#fff8e0",
    "#f3dfa6",
    "#f0cf7a",
    "rainbow",
  ),
  kaname: light(
    ["#fdf6e4", "#ead7ae", "#d6b97f"],
    "#30210c",
    "#54401c",
    "#a87732",
    "gold",
  ),
  koke: light(
    ["#f3f6dc", "#d3dfa4", "#b3c97c"],
    "#1f2d12",
    "#3a4d22",
    "#5d8a3a",
    "gold",
  ),
  kippu: light(
    ["#fffaf0", "#fdeadb", "#f9d8c6"],
    "#2b1c16",
    "#5c3a2c",
    "#d5402b",
    "gold",
  ),
  // The cover art is laid over these.
  cover: dark(["#3d3553", "#1d1830"], "#ffffff", "#ece8f6", "#ffffff"),
};

/** Kana and seals are drawn in these; everything else stays in Nunito. */
export const CARD_FONT_FAMILY = {
  mincho: "CardMincho",
  brush: "CardBrush",
  marker: "CardMarker",
  poster: "CardPoster",
  pixel: "CardPixel",
} as const;
