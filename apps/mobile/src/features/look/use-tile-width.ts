import { useWindowDimensions } from "react-native";

/** Same as `max-w-xl` on the screen's column. */
const MAX_COLUMN = 576;
export const TILE_GAP = 10;
const SIDE = 16;

/** Width of one tile when `columns` of them fill a row. */
export function useTileWidth(columns: number) {
  const { width } = useWindowDimensions();
  const room =
    Math.min(width, MAX_COLUMN) - SIDE * 2 - TILE_GAP * (columns - 1);
  return Math.floor(room / columns);
}
