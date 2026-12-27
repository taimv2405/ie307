import { useFonts } from "expo-font";

const FONTS = {
  KarutaBrush: require("../../../../assets/fonts/KarutaBrush.ttf"),
};

export function useKarutaFont(): string | undefined {
  const [isLoaded] = useFonts(FONTS);
  return isLoaded ? "KarutaBrush" : undefined;
}
