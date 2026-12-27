import type { JSX } from "react";

import type { Point } from "../../map/trails";

export const GATE_HEIGHT = 366;

/** The picture at the top of a floor, with the gate at its end. */
export type GateArt = {
  /** From the top down. The title has white letters on the first color. */
  sky: readonly string[];
  Art: () => JSX.Element;
  /** Where the lanterns for games, studying and meeting people hang. */
  hangs: readonly [Point, Point, Point];
  /** Null when the picture already shows what they hang on. */
  cord?: string | null;
};
