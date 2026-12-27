import { useColorScheme } from "nativewind";

const LIGHT = {
  mat: "#C6CC94",
  weave: "#B3BA7D",
  weaveSoft: "#D5DAA9",
  border: "#27356B",
  borderEdge: "#18224A",
  gold: "#C8A04A",
  card: "#FFFCF1",
  cardBack: "#3F6D4B",
  cardShade: "#7E8752",
  cardAccent: "#A01F3F",
  ink: "#1D1A17",
  inkSoft: "#5E574C",
  strip: "#FFFCF1",
  stripEdge: "#D8C99B",
  crimson: "#A01F3F",
  crimsonEdge: "#6F122A",
  crimsonSoft: "#FBE1E4",
  onCrimson: "#FFFFFF",
  good: "#1F6B45",
  goodSoft: "#DDF0DF",
  glow: "#F0B429",
  rival: "#27356B",
  rivalSoft: "#E1E5F6",
  quiet: "#EEE8D2",
  slot: "#B7BE82",
};

const DARK: typeof LIGHT = {
  mat: "#3D4530",
  weave: "#343B28",
  weaveSoft: "#495239",
  border: "#141B38",
  borderEdge: "#0B1026",
  gold: "#A88439",
  card: "#EFE7D0",
  cardBack: "#6FA07B",
  cardShade: "#1C2115",
  cardAccent: "#A01F3F",
  ink: "#1D1A17",
  inkSoft: "#5E574C",
  strip: "#26221C",
  stripEdge: "#574B31",
  crimson: "#F08AA0",
  crimsonEdge: "#B1546A",
  crimsonSoft: "#4A1A27",
  onCrimson: "#2B0A13",
  good: "#8FD9AC",
  goodSoft: "#1D3A29",
  glow: "#FFC94D",
  rival: "#AAB8F2",
  rivalSoft: "#262F57",
  quiet: "#383227",
  slot: "#343B28",
};

export type KarutaColors = typeof LIGHT & {
  panelInk: string;
  panelSoft: string;
};

export function useKarutaColors(): KarutaColors {
  const { colorScheme } = useColorScheme();
  return colorScheme === "dark"
    ? { ...DARK, panelInk: "#F6EEDA", panelSoft: "#C9BE9F" }
    : { ...LIGHT, panelInk: LIGHT.ink, panelSoft: LIGHT.inkSoft };
}
