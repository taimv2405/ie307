import type { CardPaper, CardPattern, Drawing } from "@ie307/contracts";
import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Defs,
  G,
  LinearGradient,
  Path,
  Pattern,
  Rect,
  Stop,
} from "react-native-svg";

import { DrawingArt } from "@/components/look/drawing-art";

import { PAPER_PRINTS, PRINT_HEIGHT, PRINT_WIDTH } from "./paper-prints";
import { PAPERS } from "./papers";
import { PATTERN_TILES } from "./patterns";

type PaperArtProps = {
  paper: CardPaper;
  pattern: CardPattern | null;
  cover: Drawing | null;
  width: number;
  height: number;
  /** How large the pattern is drawn; 1 on a card that is 340 wide. */
  scale: number;
};

/** The paper of a card with the pattern printed on it. Fills its parent. */
export function PaperArt({
  paper: paperId,
  pattern,
  cover,
  width,
  height,
  scale,
}: PaperArtProps) {
  // Browsers look these up in the whole page, so every card needs its own.
  const id = useId().replace(/[^\w-]/g, "");
  const paper = PAPERS[paperId];
  const tile = pattern && PATTERN_TILES[pattern];
  const showsCover = paperId === "cover" && cover !== null;
  const print = PAPER_PRINTS[paperId];
  const printScale = Math.max(width / PRINT_WIDTH, height / PRINT_HEIGHT);

  return (
    <View style={StyleSheet.absoluteFill}>
      {showsCover && <DrawingArt drawing={cover} />}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`paper-${id}`} x1="0" y1="0" x2="1" y2="1">
            {paper.colors.map((color, index) => (
              <Stop
                key={index}
                offset={index / (paper.colors.length - 1)}
                stopColor={color}
              />
            ))}
          </LinearGradient>
          {tile && (
            <Pattern
              id={`pattern-${id}`}
              patternUnits="userSpaceOnUse"
              width={tile.width * scale}
              height={tile.height * scale}
              viewBox={`0 0 ${tile.width} ${tile.height}`}
            >
              <Path
                d={tile.path}
                fill={tile.kind === "shapes" ? paper.accent : "none"}
                stroke={tile.kind === "lines" ? paper.accent : "none"}
                strokeWidth={1.1}
              />
            </Pattern>
          )}
        </Defs>
        <Rect
          width={width}
          height={height}
          fill={showsCover ? "#120d1f" : `url(#paper-${id})`}
          // Dark enough for white letters over any cover.
          opacity={showsCover ? 0.5 : 1}
        />
        {print && (
          <G
            transform={`translate(${(width - PRINT_WIDTH * printScale) / 2} ${(height - PRINT_HEIGHT * printScale) / 2}) scale(${printScale})`}
          >
            {print.map(({ d, color, opacity, line, dash }, index) => (
              <Path
                key={index}
                d={d}
                fill={line ? "none" : color}
                stroke={line ? color : "none"}
                strokeWidth={line}
                strokeDasharray={dash}
                strokeLinecap={dash ? "butt" : "round"}
                strokeLinejoin="round"
                opacity={opacity}
              />
            ))}
          </G>
        )}
        {tile && (
          <Rect
            width={width}
            height={height}
            fill={`url(#pattern-${id})`}
            opacity={
              tile.kind === "shapes"
                ? paper.accentOpacity * 0.55
                : paper.accentOpacity
            }
          />
        )}
      </Svg>
    </View>
  );
}
