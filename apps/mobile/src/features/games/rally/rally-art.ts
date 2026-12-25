import type { RallyAction, RallyPuppet } from "@ie307/contracts";

export const PUPPET_ART: Record<RallyPuppet, number> = {
  catInBox: require("../../../../assets/images/rally/cat.webp"),
  catOnRoof: require("../../../../assets/images/rally/cat.webp"),
  bigDog: require("../../../../assets/images/rally/dog.webp"),
  smallDog: require("../../../../assets/images/rally/dog.webp"),
  redFish: require("../../../../assets/images/rally/red-fish.webp"),
  blueFish: require("../../../../assets/images/rally/blue-fish.webp"),
  oni: require("../../../../assets/images/rally/oni.webp"),
};

export const ACTION_ART: Record<RallyAction, number> = {
  eat: require("../../../../assets/images/rally/eat.webp"),
  chase: require("../../../../assets/images/rally/chase.webp"),
  push: require("../../../../assets/images/rally/push.webp"),
  save: require("../../../../assets/images/rally/save.webp"),
  wake: require("../../../../assets/images/rally/wake.webp"),
  bite: require("../../../../assets/images/rally/bite.webp"),
  call: require("../../../../assets/images/rally/call.webp"),
  wash: require("../../../../assets/images/rally/wash.webp"),
  order: require("../../../../assets/images/rally/order.webp"),
};

export const SCENE_ART = {
  house: require("../../../../assets/images/rally/house.webp") as number,
  bubbles: require("../../../../assets/images/rally/bubbles.webp") as number,
  dash: require("../../../../assets/images/rally/dash.webp") as number,
  hit: require("../../../../assets/images/rally/hit.webp") as number,
};

export const THEATER = {
  light: {
    wallTop: "#F9DDA6",
    wallBottom: "#E8AE6A",
    glow: "#FFF6DA",
    floorTop: "#C98A50",
    floorBottom: "#8E5227",
    plank: "#7A431D",
    string: "#7A431D",
  },
  dark: {
    wallTop: "#4A2B45",
    wallBottom: "#2B1830",
    glow: "#FFCF87",
    floorTop: "#7C4A2B",
    floorBottom: "#45260F",
    plank: "#2F180A",
    string: "#F0C98A",
  },
} as const;

export const CURTAIN = {
  light: "#D8394A",
  main: "#B3202E",
  dark: "#7E1220",
  gold: "#F2B93B",
} as const;

export const INK = "#4A2412";
export const PAPER = "#FFF8EA";
export const ARROW = "#E4572E";
export const ARROW_EDGE = "#FFF8EA";
