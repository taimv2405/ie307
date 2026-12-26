import type { ClimbFloor } from "@ie307/contracts";

import { Tale } from "../tale";
import { WordList } from "../word-list";
import { Creatures } from "./creatures";
import { PictureScroll } from "./picture-scroll";
import { Treasures } from "./treasures";

type FindsProps = {
  floor: ClimbFloor;
  /** The last station the learner has reached. */
  station: number;
};

/** What the stations of a floor give away: words, or a tale. */
export function Finds({ floor, station }: FindsProps) {
  switch (floor) {
    case "palace":
      return <Tale station={station} />;
    case "ship":
      return <Treasures station={station} />;
    case "deep":
      return <Creatures station={station} />;
    case "dragon":
      return <PictureScroll station={station} />;
    default:
      return <WordList floor={floor} station={station} />;
  }
}
