import Svg, { Path } from "react-native-svg";

const STAR = `M${Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  const radius = i % 2 ? 12 : 25;
  return `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
}).join("L")}Z`;

/** Outlined like the dragon. Fills the box it is in. */
export function StarShape() {
  return (
    <Svg width="100%" height="100%" viewBox="-32 -32 64 64">
      <Path
        d={STAR}
        fill="#FFC94D"
        stroke="#0B4C96"
        strokeWidth={5.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
