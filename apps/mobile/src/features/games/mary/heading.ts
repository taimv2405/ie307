export function toHeading(angle: number): number {
  "worklet";
  return ((angle % 360) + 360) % 360;
}

export function getTurn(from: number, to: number): number {
  "worklet";
  const turn = Math.abs(toHeading(from) - toHeading(to));
  return Math.min(turn, 360 - turn);
}
