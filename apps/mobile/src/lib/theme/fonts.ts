import type { FontMap } from "expo-font";

/** Nunito has Vietnamese glyphs; Japanese falls back to the system font. */
export const APP_FONT_FAMILY = "Nunito";

export const NIGHT_FONT_FAMILY = "Shippori Mincho";

export const APP_FONTS: FontMap = [
  {
    fontFamily: NIGHT_FONT_FAMILY,
    fontDefinitions: [
      {
        path: require("../../../assets/fonts/ShipporiMincho-Bold-mary.ttf"),
        weight: 700,
      },
    ],
  },
  {
    fontFamily: APP_FONT_FAMILY,
    fontDefinitions: [
      {
        path: require("../../../assets/fonts/Nunito_400Regular.ttf"),
        weight: 400,
      },
      {
        path: require("../../../assets/fonts/Nunito_600SemiBold.ttf"),
        weight: 600,
      },
      {
        path: require("../../../assets/fonts/Nunito_700Bold.ttf"),
        weight: 700,
      },
      {
        path: require("../../../assets/fonts/Nunito_800ExtraBold.ttf"),
        weight: 800,
      },
    ],
  },
];
