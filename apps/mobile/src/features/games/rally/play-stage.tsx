import { RALLY_PUPPETS, type RallySentence } from "@ie307/contracts";
import { Image } from "expo-image";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";

import { ArrowLayer } from "./arrow-layer";
import { PuppetFigure } from "./puppet";
import { ACTION_ART, CURTAIN, INK, PAPER, SCENE_ART } from "./rally-art";
import { StageFrame, StageFront } from "./stage-frame";
import { type Effect, planPlay, type Play, type Pose } from "./stage-plan";
import { toPlaySteps } from "./to-play-steps";

const CURTAIN_MS = 650;

function toPercent(at: number, ms: number) {
  return `${Math.min(100, (at / ms) * 100).toFixed(2)}%` as const;
}

function toPuppetKeyframes(track: Pose[], ms: number) {
  return Object.fromEntries(
    track.map(({ at, x, y, scale, flip, rotate, opacity }) => [
      toPercent(at, ms),
      {
        opacity,
        transform: [
          { translateX: x },
          { translateY: y },
          { rotate: `${rotate}deg` },
          { scaleX: scale * flip },
          { scaleY: scale },
        ],
      },
    ]),
  );
}

function toEffectKeyframes({ kind, from, to }: Effect, ms: number) {
  const pose = (opacity: number, y: number, scale: number, rotate = 0) => ({
    opacity,
    transform: [{ translateY: y }, { scale }, { rotate: `${rotate}deg` }],
  });
  const middle = (from + to) / 2;
  const tilt = kind === "wake" ? 16 : 0;
  const rise = kind === "bubbles" || kind === "sleep" ? -18 : 0;
  const drop = kind === "save" ? -46 : 0;
  const angle = kind === "not" ? -12 : 0;
  return {
    "0%": pose(0, drop, 0.4, angle),
    [toPercent(from, ms)]: pose(0, drop, 0.4, angle),
    [toPercent(from + 130, ms)]: pose(1, 0, 1.12, angle || -tilt),
    [toPercent(from + 210, ms)]: pose(1, rise * 0.3, 1, angle || tilt),
    [toPercent(Math.max(middle, from + 230), ms)]: pose(
      1,
      rise * 0.7,
      1,
      angle || -tilt,
    ),
    [toPercent(Math.max(to - 110, from + 260), ms)]: pose(
      1,
      rise,
      1,
      angle || tilt,
    ),
    [toPercent(Math.max(to, from + 370), ms)]: pose(0, rise * 1.2, 0.8, angle),
    "100%": pose(0, drop, 0.4, angle),
  };
}

type PlayStageProps = {
  sentence: RallySentence;
  curtainKey: string;
  isShown?: boolean;
  minHeight?: number;
};

export function PlayStage({
  sentence,
  curtainKey,
  isShown = true,
  minHeight = 150,
}: PlayStageProps) {
  const isStill = useMotionMs()(1) === 0;
  const steps = toPlaySteps(sentence);
  const key = JSON.stringify(steps);

  return (
    <StageFrame testID="rally-play" sentence={sentence} minHeight={minHeight}>
      {(setup) => {
        const { size, spots } = setup;
        const play = planPlay(steps, size);
        const isMoving = isShown && !isStill;
        const puppets = RALLY_PUPPETS.map((puppet) => {
          const spot = spots[puppet];
          const track = isMoving ? play.tracks[puppet] : undefined;
          const isInvolved =
            !isShown ||
            steps.some(({ from, to }) => from === puppet || to === puppet);
          return (
            <Animated.View
              key={`${puppet}-${isMoving ? key : ""}`}
              style={{
                position: "absolute",
                left: spot.x - spot.width / 2,
                top: spot.y - spot.height / 2,
                opacity: isInvolved ? 1 : 0.45,
                ...(track && {
                  animationName: toPuppetKeyframes(track, play.ms),
                  animationDuration: play.ms,
                  animationDelay: CURTAIN_MS,
                  animationIterationCount: "infinite" as const,
                  animationTimingFunction: "ease-in-out" as const,
                }),
              }}
            >
              <PuppetFigure puppet={puppet} spot={spot} />
            </Animated.View>
          );
        });
        return (
          <>
            {puppets}
            <StageFront {...setup} curtainKey={curtainKey} />
            {isMoving && <Effects key={key} play={play} />}
            {isShown && isStill && (
              <ArrowLayer arrows={steps} size={size} spots={spots} />
            )}
          </>
        );
      }}
    </StageFrame>
  );
}

function Effects({ play }: { play: Play }) {
  return play.effects.map((effect, index) => (
    <Animated.View
      key={index}
      aria-hidden
      style={{
        position: "absolute",
        left: effect.x - 70,
        top: effect.y - 40,
        width: 140,
        height: 80,
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        opacity: 0,
        animationName: toEffectKeyframes(effect, play.ms),
        animationDuration: play.ms,
        animationDelay: CURTAIN_MS,
        animationIterationCount: "infinite",
        animationTimingFunction: "ease-out",
      }}
    >
      <EffectArt effect={effect} />
    </Animated.View>
  ));
}

const CRUMBS = [
  [-20, -10, 7],
  [16, -16, 6],
  [24, 6, 8],
  [-26, 10, 6],
  [2, 16, 7],
  [0, -24, 5],
] as const;

function EffectArt({ effect }: { effect: Effect }) {
  const { kind, size, text, action } = effect;
  switch (kind) {
    case "hit":
    case "bubbles":
    case "dash":
      return (
        <Image
          source={SCENE_ART[kind]}
          style={{ width: size, height: size }}
          contentFit="contain"
        />
      );
    case "wake":
    case "save":
      return (
        <Image
          source={ACTION_ART[kind]}
          style={{ width: size, height: size }}
          contentFit="contain"
        />
      );
    case "crumbs":
      return (
        <View style={{ width: size, height: size }}>
          {CRUMBS.map(([x, y, dot], index) => (
            <View
              key={index}
              style={{
                position: "absolute",
                left: size / 2 + x,
                top: size / 2 + y,
                width: dot,
                height: dot,
                borderRadius: dot,
                backgroundColor: index % 2 === 0 ? "#F2B93B" : "#E4572E",
              }}
            />
          ))}
        </View>
      );
    case "order":
      return (
        <View
          style={{ backgroundColor: PAPER, borderColor: INK }}
          className="flex-row items-center gap-1 rounded-2xl border-2 px-2 py-1"
        >
          <Image
            source={ACTION_ART[action ?? "order"]}
            style={{ width: size * 0.72, height: size * 0.72 }}
            contentFit="contain"
          />
          <Text style={{ color: INK }} className="text-lg font-black leading-6">
            ！
          </Text>
        </View>
      );
    case "hey":
      return (
        <View
          style={{ backgroundColor: PAPER, borderColor: INK }}
          className="rounded-2xl border-2 px-2.5 py-0.5"
        >
          <Text
            allowFontScaling={false}
            style={{ color: INK }}
            className="text-[15px] font-black leading-6"
          >
            {text}
          </Text>
        </View>
      );
    case "not":
      return (
        <View
          style={{ borderColor: CURTAIN.main, backgroundColor: PAPER }}
          className="rounded-xl border-[3px] px-2.5"
        >
          <Text
            allowFontScaling={false}
            style={{ color: CURTAIN.main }}
            className="text-xl font-black leading-8"
          >
            {text}
          </Text>
        </View>
      );
    case "count":
      return (
        <View
          style={{ backgroundColor: CURTAIN.gold }}
          className="rounded-full px-2.5"
        >
          <Text
            allowFontScaling={false}
            style={{ color: INK }}
            className="text-base font-black leading-7"
          >
            {text}
          </Text>
        </View>
      );
    case "sleep":
      return (
        <Text
          allowFontScaling={false}
          style={{ color: PAPER, textShadowColor: INK, textShadowRadius: 4 }}
          className="text-lg font-black italic leading-7"
        >
          {text}
        </Text>
      );
  }
}
