import { Circle, Ellipse, Path } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

/** Faces right, about 180 wide, with the neck at 0 0. */
export function DragonHead() {
  return (
    <>
      <Path
        d="M-22 -30C-44 -40 -62 -34 -76 -44C-68 -26 -58 -22 -50 -20C-66 -16 -76 -8 -88 -10C-74 4 -60 4 -48 0C-60 8 -66 18 -78 22C-60 28 -46 22 -36 16L-10 14Z"
        fill="#cf3b28"
      />
      <Stroke
        d="M-8 -30C-14 -48 -30 -56 -48 -54M-24 -50C-26 -60 -22 -66 -16 -72M8 -32C8 -48 -2 -60 -14 -64"
        color="#ffd36b"
        width={6}
      />
      <Path
        d="M4 14L60 8C66 12 62 22 52 23L10 30C-4 32 -20 26 -26 14Z"
        fill="#277a70"
      />
      <Path d="M10 6L66 0L60 10L6 18Z" fill="#8a1f10" />
      <Path
        d="M-38 0C-40 -22 -18 -38 6 -34C18 -32 24 -26 34 -24C46 -26 60 -24 68 -14C74 -6 70 4 62 5L24 9C16 10 12 14 6 18C-14 22 -36 18 -38 0Z"
        fill="#2f8f83"
      />
      <Path
        d="M28 8L31 16L35 7ZM42 7L45 14L49 6ZM56 5L58 13L63 4ZM22 21L25 13L29 20ZM38 19L41 11L45 18Z"
        fill="#ffffff"
      />
      <Path
        d="M-4 -30C6 -36 20 -30 26 -22C16 -24 4 -22 -4 -18Z"
        fill="#e3b95b"
      />
      <Circle cx={12} cy={-14} r={7.5} fill="#ffffff" />
      <Circle cx={14} cy={-13} r={4} fill="#12263f" />
      <Circle cx={15.4} cy={-14.4} r={1.2} fill="#ffffff" />
      <Ellipse cx={60} cy={-13} rx={3.4} ry={2.2} fill="#1a5750" />
      <Stroke
        d="M64 -4C82 -20 92 -2 110 -16M60 4C78 14 76 30 96 34"
        color="#ffe0b0"
        width={3.4}
      />
      <Path
        d="M8 28C6 40 -2 46 -10 48C-6 40 -8 34 -6 28ZM22 26C22 36 16 42 10 46C14 38 12 32 12 28Z"
        fill="#cf3b28"
      />
    </>
  );
}
