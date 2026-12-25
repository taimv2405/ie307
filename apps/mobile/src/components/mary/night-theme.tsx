import type { MaryHaunting } from "@ie307/contracts";
import { vars } from "nativewind";
import type { ComponentProps } from "react";
import { View } from "react-native";

export type NightColors = {
  sky: readonly [string, string, string];
  moon: string;
  halo: string;
  ring: string;
  danger: string;
  glow: string;
  text: string;
  faint: string;
};

export const NIGHT_COLORS: Record<MaryHaunting, NightColors> = {
  ghost: {
    sky: ["#04060E", "#0A1024", "#16203F"],
    moon: "#E8E6DA",
    halo: "#8FA6E8",
    ring: "#7F92C9",
    danger: "#E2475A",
    glow: "#FFC873",
    text: "#E6EAF7",
    faint: "#93A0C4",
  },
  cat: {
    sky: ["#150B12", "#2A1520", "#4A2430"],
    moon: "#FFE2AE",
    halo: "#F6A860",
    ring: "#D9A27E",
    danger: "#F6A24C",
    glow: "#FFC873",
    text: "#FBEEDF",
    faint: "#D0AE98",
  },
};

const NIGHT_VARS = {
  ghost: vars({
    "--background": "226 56% 5%",
    "--foreground": "226 48% 94%",
    "--card": "226 44% 12%",
    "--card-foreground": "226 48% 94%",
    "--primary": "353 72% 55%",
    "--primary-foreground": "0 0% 100%",
    "--primary-edge": "353 68% 36%",
    "--secondary": "226 38% 19%",
    "--secondary-foreground": "226 48% 94%",
    "--muted": "226 38% 19%",
    "--muted-foreground": "224 30% 71%",
    "--accent": "226 38% 22%",
    "--accent-foreground": "226 48% 94%",
    "--border": "226 34% 24%",
    "--input": "226 34% 28%",
    "--outline": "226 34% 28%",
    "--ring": "226 60% 70%",
    "--destructive": "353 90% 72%",
    "--primary-container": "226 40% 21%",
    "--primary-container-foreground": "226 48% 94%",
    "--warm": "38 100% 72%",
    "--success": "152 52% 66%",
  }),
  cat: vars({
    "--background": "336 32% 7%",
    "--foreground": "32 78% 93%",
    "--card": "344 34% 14%",
    "--card-foreground": "32 78% 93%",
    "--primary": "31 90% 62%",
    "--primary-foreground": "344 45% 11%",
    "--primary-edge": "24 72% 42%",
    "--secondary": "346 30% 22%",
    "--secondary-foreground": "32 78% 93%",
    "--muted": "346 30% 22%",
    "--muted-foreground": "24 37% 75%",
    "--accent": "346 30% 25%",
    "--accent-foreground": "32 78% 93%",
    "--border": "348 27% 27%",
    "--input": "348 27% 32%",
    "--outline": "348 27% 32%",
    "--ring": "31 90% 62%",
    "--destructive": "12 92% 74%",
    "--primary-container": "346 31% 24%",
    "--primary-container-foreground": "32 78% 93%",
    "--warm": "38 100% 72%",
    "--success": "110 38% 68%",
  }),
};

type NightThemeProps = ComponentProps<typeof View> & {
  haunting: MaryHaunting;
};

export function NightTheme({ haunting, style, ...props }: NightThemeProps) {
  return <View style={[NIGHT_VARS[haunting], style]} {...props} />;
}
