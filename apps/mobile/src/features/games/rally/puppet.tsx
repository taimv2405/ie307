import type { RallyPuppet } from "@ie307/contracts";
import { Image } from "expo-image";
import { useColorScheme } from "nativewind";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useMotionMs } from "@/lib/motion";

import { PUPPET_ART, SCENE_ART, THEATER } from "./rally-art";
import type { Spot } from "./stage-plan";

const STRING = 640;
const SWAY_MS: Record<RallyPuppet, number> = {
  catInBox: 2300,
  catOnRoof: 2900,
  bigDog: 3100,
  smallDog: 1900,
  redFish: 2500,
  blueFish: 2100,
  oni: 2700,
};
const sway = {
  from: { transform: [{ rotate: "-2.2deg" }, { translateY: 0 }] },
  to: { transform: [{ rotate: "2.2deg" }, { translateY: -2 }] },
};

export function PuppetFigure({
  puppet,
  spot,
}: {
  puppet: RallyPuppet;
  spot: Spot;
}) {
  const { colorScheme } = useColorScheme();
  const ms = useMotionMs();
  const { width, height } = spot;

  return (
    <View style={{ width, height }}>
      <View
        style={{
          position: "absolute",
          left: width / 2 - 0.75,
          bottom: height * 0.84,
          width: 1.5,
          height: STRING,
          opacity: 0.38,
          backgroundColor: THEATER[colorScheme ?? "light"].string,
        }}
      />
      <Animated.View
        style={{
          transformOrigin: "top",
          animationName: ms(1) === 0 ? undefined : sway,
          animationDuration: SWAY_MS[puppet],
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDirection: "alternate",
        }}
      >
        <Image
          source={PUPPET_ART[puppet]}
          style={{ width, height }}
          contentFit="contain"
          accessible={false}
        />
      </Animated.View>
    </View>
  );
}

export function House({ spot, scale }: { spot: Spot; scale: number }) {
  const size = 96 * scale;
  return (
    <Image
      source={SCENE_ART.house}
      style={{
        position: "absolute",
        left: spot.x - size / 2,
        top: spot.y + spot.height * 0.4,
        width: size,
        height: size * 0.96,
      }}
      contentFit="contain"
      accessible={false}
    />
  );
}

function getBox(spot: Spot) {
  const width = spot.width * 1.5;
  const height = spot.height * 0.98;
  return {
    left: spot.x - width / 2,
    top: spot.y - spot.height * 0.3,
    width,
    height,
  };
}

export function BoxBack({ spot }: { spot: Spot }) {
  const { left, top, width, height } = getBox(spot);
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 90 58"
      style={{ position: "absolute", left, top }}
    >
      <Path d="M14 12 L22 3 H68 L76 12 V30 H14 Z" fill="#6E431F" />
      <Path d="M14 12 L22 3 L10 0 L1 8 Z" fill="#D9A566" />
      <Path d="M76 12 L68 3 L80 0 L89 8 Z" fill="#C78F4F" />
    </Svg>
  );
}

export function BoxFront({ spot }: { spot: Spot }) {
  const { left, top, width, height } = getBox(spot);
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 90 58"
      style={{ position: "absolute", left, top, pointerEvents: "none" }}
    >
      <Path d="M14 20 H76 V53 Q76 56 73 56 H17 Q14 56 14 53 Z" fill="#D29A5B" />
      <Path d="M14 20 H76 V25 H14 Z" fill="#B97F42" />
      <Path d="M39 20 H51 V38 H39 Z" fill="#A66C33" opacity={0.75} />
      <Path d="M58 44 H70 V51 H58 Z" fill="#FFF3DE" opacity={0.9} />
      <Path d="M14 20 L5 29 L9 31 L16 25 Z" fill="#E3B67C" />
      <Path d="M76 20 L85 29 L81 31 L74 25 Z" fill="#D9A566" />
    </Svg>
  );
}
