import {
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbSpot,
} from "@ie307/contracts";
import { Circle } from "react-native-svg";

import { Stroke } from "@/components/svg-paint";

import {
  type BandId,
  getStationPoint,
  getTrailPath,
  getWalkedPath,
} from "./bands";

const SHADE = "#172840";

export function DottedTrail({ d, opacity }: { d: string; opacity: number }) {
  return (
    <Stroke
      d={d}
      color="#ffffff"
      width={4.5}
      strokeDasharray="0.5 11"
      opacity={opacity}
    />
  );
}

/** The way through a band that nobody can go through yet. */
export function LockedTrail({
  id,
}: {
  id: Extract<BandId, "secret" | "moon">;
}) {
  return <DottedTrail d={getTrailPath(id)} opacity={0.7} />;
}

type TrailProps = {
  floor: ClimbFloor;
  /** How far the learner has been on this floor. */
  spot?: ClimbSpot;
  /** Where they have gone on to through its gate. */
  onward: readonly ClimbFloor[];
  color: string;
};

export function Trail({ floor, spot, onward, color }: TrailProps) {
  const way = getTrailPath(floor);
  const walked = spot && getWalkedPath(spot, onward);
  return (
    <>
      <Stroke d={way} color={SHADE} width={9} opacity={0.16} />
      <DottedTrail d={way} opacity={0.95} />
      {walked && (
        <>
          <Stroke d={walked} color="#ffffff" width={9} />
          <Stroke d={walked} color={color} width={5.5} />
        </>
      )}
    </>
  );
}

export function Stations({ floor }: { floor: ClimbFloor }) {
  return Array.from({ length: CLIMB_STATIONS }, (_, index) => {
    const { x, y } = getStationPoint(floor, index + 1);
    const isLast = index + 1 === CLIMB_STATIONS;
    // The dragon guards a pearl, and that is where its floor ends.
    return isLast && floor === "dragon" ? (
      <Circle
        key={index}
        cx={x}
        cy={y}
        r={15}
        fill="#fff3cf"
        stroke="#ffffff"
        strokeWidth={3}
      />
    ) : (
      <Circle
        key={index}
        cx={x}
        cy={y}
        r={isLast ? 6.5 : 4.5}
        fill="#ffd36b"
        stroke="#ffffff"
        strokeWidth={1.8}
      />
    );
  });
}
