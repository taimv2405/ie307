import type { Drawing } from "@ie307/contracts";
import type { ReactNode } from "react";

import { drawSvg, useLoadedStyle } from "@/lib/look/draw";

import { SvgArt } from "./svg-art";

type DrawingArtProps = {
  drawing: Drawing;
  /** Shown when the style cannot be read, for example offline on the web. */
  fallback?: ReactNode;
};

/** Fills its parent with the drawing. */
export function DrawingArt({ drawing, fallback = null }: DrawingArtProps) {
  const style = useLoadedStyle(drawing.style);
  if (style === "failed") return fallback;
  return style && <SvgArt xml={drawSvg(style, drawing)} />;
}
