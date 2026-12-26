import { useFonts } from "expo-font";

const CARD_FONTS = {
  CardMincho: require("../../../assets/fonts/CardMincho.ttf"),
  CardBrush: require("../../../assets/fonts/CardBrush.ttf"),
  CardMarker: require("../../../assets/fonts/CardMarker.ttf"),
  CardPoster: require("../../../assets/fonts/CardPoster.ttf"),
  CardPixel: require("../../../assets/fonts/CardPixel.ttf"),
};

/**
 * Loads the Japanese fonts with the first card instead of with the app. Until
 * then, or if that fails, the device's own Japanese font is used.
 */
export function useCardFonts(): boolean {
  const [isLoaded] = useFonts(CARD_FONTS);
  return isLoaded;
}
