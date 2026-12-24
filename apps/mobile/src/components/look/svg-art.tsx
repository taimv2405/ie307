import { StyleSheet } from "react-native";
import { SvgXml } from "react-native-svg";

type SvgArtProps = { xml: string };

/**
 * react-native-svg ignores blend modes, which would leave some patterns in
 * plain black on their background. Letting the background through is close.
 */
function replaceBlendModes(xml: string) {
  return xml.replace(/style="mix-blend-mode:\s*overlay;?"/g, 'opacity="0.45"');
}

/** Fills its parent with an SVG, cropping what does not fit. */
export function SvgArt({ xml }: SvgArtProps) {
  return (
    <SvgXml
      xml={replaceBlendModes(xml)}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill}
    />
  );
}
