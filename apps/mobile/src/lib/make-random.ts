/** The same numbers from 0 to 1 on every device and at every start. */
export function makeRandom(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
