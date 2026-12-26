import { Image } from "expo-image";
import { StyleSheet } from "react-native";

type SvgArtProps = { xml: string };

/** The browser draws SVG images itself, blend modes included. */
export function SvgArt({ xml }: SvgArtProps) {
  return (
    <Image
      source={{ uri: `data:image/svg+xml;utf8,${encodeURIComponent(xml)}` }}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      accessible={false}
    />
  );
}
