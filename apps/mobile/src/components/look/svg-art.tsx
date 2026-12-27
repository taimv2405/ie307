import { StyleSheet } from "react-native";
import { type JsxAST, parse, SvgAst } from "react-native-svg";

type SvgArtProps = { xml: string };

/**
 * react-native-svg ignores blend modes, which would leave some patterns in
 * plain black on their background. Letting the background through is close.
 */
function replaceBlendModes(xml: string) {
  return xml.replace(/style="mix-blend-mode:\s*overlay;?"/g, 'opacity="0.45"');
}

const MAX_READ = 100;
const read = new Map<string, JsxAST | null>();

/** Reads each picture once: the same avatar is next to many messages. */
function readSvg(xml: string) {
  const known = read.get(xml);
  if (known !== undefined) return known;
  const ast = parse(replaceBlendModes(xml));
  if (read.size >= MAX_READ) {
    const oldest = read.keys().next().value;
    if (oldest !== undefined) read.delete(oldest);
  }
  read.set(xml, ast);
  return ast;
}

/** Fills its parent with an SVG, cropping what does not fit. */
export function SvgArt({ xml }: SvgArtProps) {
  return (
    <SvgAst
      ast={readSvg(xml)}
      override={{
        width: "100%",
        height: "100%",
        preserveAspectRatio: "xMidYMid slice",
        style: StyleSheet.absoluteFill,
      }}
    />
  );
}
