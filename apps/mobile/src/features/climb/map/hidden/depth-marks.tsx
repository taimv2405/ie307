import { Path, Text } from "react-native-svg";

import { MAP_WIDTH } from "../trails";

const GAP = 20;

type DepthMarksProps = {
  height: number;
  /** Where the first long line is. */
  first: number;
  /** Heights with the depth that is reached there, in meters. */
  depths: readonly (readonly [y: number, depth: number])[];
};

/** A ruler along the right edge of the floors that are real places. */
export function DepthMarks({ height, first, depths }: DepthMarksProps) {
  const lines = Array.from({ length: Math.ceil(height / GAP) }, (_, index) => {
    const y = index * GAP;
    return `M${MAP_WIDTH} ${y}h${(y - first) % 100 === 0 ? -12 : -6}`;
  });
  return (
    <>
      <Path
        d={lines.join("")}
        stroke="#ffffff"
        strokeWidth={1.6}
        opacity={0.4}
      />
      {depths.map(([y, depth]) => (
        <Text
          key={y}
          x={MAP_WIDTH - 18}
          y={y + 4.6}
          textAnchor="end"
          fontFamily="Nunito, sans-serif"
          fontWeight={800}
          fontSize={13}
          fill="#ffffff"
        >
          {`−${depth} m`}
        </Text>
      ))}
    </>
  );
}
