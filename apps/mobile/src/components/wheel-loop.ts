/**
 * A looping wheel repeats its values this many times. It sits in the middle
 * copy and jumps back there after each scroll, so it never reaches an end.
 */
export const LOOP_COPIES = 41;

const HOME_COPY = Math.floor(LOOP_COPIES / 2);

/** The value on row `index` of a wheel with `count` values. */
export function loopValue(index: number, count: number) {
  return ((index % count) + count) % count;
}

/** The row in the middle copy that shows `value`. */
export function homeIndex(value: number, count: number) {
  return HOME_COPY * count + loopValue(value, count);
}
