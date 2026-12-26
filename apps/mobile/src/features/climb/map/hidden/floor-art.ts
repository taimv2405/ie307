import type { JSX } from "react";

type Art = () => JSX.Element;

export type ArtProps = {
  /** How much of the sky lies above the drawing, behind the header. */
  above: number;
};

/**
 * The picture of one floor. What stands on the border of two floors is drawn
 * on both of them, each showing its side, so that no line runs across the map.
 */
export type FloorArt = {
  /** Behind the trail, with its own foot and head. */
  Back: (props: ArtProps) => JSX.Element;
  /** Hides the trail. */
  Front?: Art;
  /** Its lower end, as far as it reaches into the floor below. */
  Foot?: Art;
  /** Its upper end, as far as it reaches into the floor above. */
  Head?: Art;
};
