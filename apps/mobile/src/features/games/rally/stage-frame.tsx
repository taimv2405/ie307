import type { RallyPuppet } from "@ie307/contracts";
import { type ReactNode, useState } from "react";
import { View } from "react-native";

import { BoxBack, BoxFront, House } from "./puppet";
import { CURTAIN } from "./rally-art";
import { getSpots, getStageScale, type Size, type Spot } from "./stage-plan";
import { TheaterBack, TheaterFront } from "./theater";

export type StageSetup = {
  size: Size;
  scale: number;
  spots: Record<RallyPuppet, Spot>;
};

type StageFrameProps = {
  testID: string;
  minHeight: number;
  children: (setup: StageSetup) => ReactNode;
};

export function StageFrame({ testID, minHeight, children }: StageFrameProps) {
  const [size, setSize] = useState<Size | null>(null);
  const setup = size && {
    size,
    scale: getStageScale(size),
    spots: getSpots(size),
  };

  return (
    <View
      style={{ minHeight, borderColor: CURTAIN.dark }}
      className="flex-1 overflow-hidden rounded-[26px] border-2"
    >
      <View
        testID={testID}
        className="flex-1"
        onLayout={({ nativeEvent: { layout } }) => {
          const width = Math.round(layout.width);
          const height = Math.round(layout.height);
          if (width !== size?.width || height !== size.height) {
            setSize({ width, height });
          }
        }}
      >
        {setup && (
          <>
            <TheaterBack {...setup.size} />
            <House spot={setup.spots.catOnRoof} scale={setup.scale} />
            <BoxBack spot={setup.spots.catInBox} />
            {children(setup)}
          </>
        )}
      </View>
    </View>
  );
}

export function StageFront({
  size,
  spots,
  curtainKey,
}: StageSetup & { curtainKey: string }) {
  return (
    <>
      <BoxFront spot={spots.catInBox} />
      <TheaterFront {...size} playKey={curtainKey} />
    </>
  );
}
