// Lucian UX/UI Prompt #206 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#206

import {
  getRallyName,
  MAX_RALLY_ARROWS,
  RALLY_PUPPETS,
  type RallyAction,
  type RallyArrow,
  type RallyPuppet,
  type RallySentence,
} from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { toAppLanguage } from "@/lib/i18n";

import { ArrowLayer } from "./arrow-layer";
import { PuppetFigure } from "./puppet";
import { ARROW, ARROW_EDGE, CURTAIN } from "./rally-art";
import { StageFrame, StageFront, type StageSetup } from "./stage-frame";
import { ActionMenu, StampMenu } from "./stage-menu";
import { findPuppet, type Spot } from "./stage-plan";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const REACH = 34;
const DROP_REACH = 46;
const SNAP = { damping: 14, stiffness: 260 };

type ActStageProps = {
  sentence: RallySentence;
  curtainKey: string;
  arrows: RallyArrow[];
  actions: RallyAction[];
  isLocked: boolean;
  onChange: (arrows: RallyArrow[]) => void;
};

export function ActStage(props: ActStageProps) {
  return (
    <StageFrame testID="rally-stage" sentence={props.sentence} minHeight={200}>
      {(setup) => <ActLayer {...setup} {...props} />}
    </StageFrame>
  );
}

type Link = { from: RallyPuppet; to: RallyPuppet };

function ActLayer({ curtainKey, ...setup }: StageSetup & ActStageProps) {
  const { size, spots, arrows, actions, isLocked, onChange } = setup;
  const [selected, setSelected] = useState<RallyPuppet | null>(null);
  const [link, setLink] = useState<Link | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const places = RALLY_PUPPETS.map((puppet) => spots[puppet]);
  const isBusy = link !== null || editing !== null;

  const source = useSharedValue(-1);
  const target = useSharedValue(-1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  function connect(from: RallyPuppet, to: RallyPuppet) {
    setSelected(null);
    const isKnown = arrows.some(
      (arrow) => arrow.from === from && arrow.to === to,
    );
    if (from !== to && (isKnown || arrows.length < MAX_RALLY_ARROWS)) {
      setLink({ from, to });
    }
  }

  function drop(from: number, to: number) {
    connect(RALLY_PUPPETS[from], RALLY_PUPPETS[to]);
  }

  function press(puppet: RallyPuppet) {
    if (selected === null) setSelected(puppet);
    else if (selected === puppet) setSelected(null);
    else connect(selected, puppet);
  }

  function pick(action: RallyAction) {
    if (!link) return;
    const index = arrows.findIndex(
      ({ from, to }) => from === link.from && to === link.to,
    );
    onChange(
      index === -1
        ? [...arrows, { ...link, action, stamp: 1 }]
        : arrows.map((arrow, other) =>
            other === index ? { ...arrow, action } : arrow,
          ),
    );
    setLink(null);
  }

  const drag = usePanGesture({
    enabled: !isLocked,
    minDistance: 6,
    onBegin: (event) => {
      "worklet";
      source.set(findPuppet(places, event.x, event.y, REACH));
    },
    onUpdate: (event) => {
      "worklet";
      if (source.get() === -1) return;
      const hovered = findPuppet(places, event.x, event.y, REACH);
      target.set(hovered === source.get() ? -1 : hovered);
      x.set(event.x);
      y.set(event.y);
    },
    onDeactivate: (event) => {
      "worklet";
      if (event.canceled || source.get() === -1) return;
      const end = findPuppet(places, event.x, event.y, DROP_REACH);
      if (end !== -1 && end !== source.get()) {
        scheduleOnRN(drop, source.get(), end);
      }
    },
    onFinalize: () => {
      "worklet";
      source.set(-1);
      target.set(-1);
      x.set(0);
      y.set(0);
    },
  });

  const edited = editing === null ? undefined : arrows.at(editing);
  const middle = edited && {
    x: (spots[edited.from].x + spots[edited.to].x) / 2,
    y: (spots[edited.from].y + spots[edited.to].y) / 2,
  };

  return (
    <View style={{ position: "absolute", ...size }}>
      <GestureDetector gesture={drag}>
        <View
          testID="rally-drag"
          collapsable={false}
          style={{ position: "absolute", ...size }}
        >
          {RALLY_PUPPETS.map((puppet, index) => (
            <ActPuppet
              key={puppet}
              index={index}
              puppet={puppet}
              spot={spots[puppet]}
              source={source}
              target={target}
              isSelected={selected === puppet || link?.from === puppet}
              isAimed={link?.to === puppet}
              isLocked={isLocked}
              onPress={() => press(puppet)}
            />
          ))}
          <StageFront {...setup} curtainKey={curtainKey} />
        </View>
      </GestureDetector>
      <ArrowLayer
        arrows={[
          ...arrows.filter(
            ({ from, to }) => from !== link?.from || to !== link.to,
          ),
          ...(link ? [{ ...link, action: null, stamp: 1 as const }] : []),
        ]}
        size={size}
        spots={spots}
        onPressLabel={isLocked || isBusy ? undefined : setEditing}
      />
      <Rope places={places} source={source} target={target} x={x} y={y} />
      {link && !isLocked && (
        <ActionMenu
          at={spots[link.to]}
          gap={spots[link.to].height / 2 + 14}
          size={size}
          actions={actions}
          onPick={pick}
          onClose={() => setLink(null)}
        />
      )}
      {edited && middle && !isLocked && (
        <StampMenu
          at={middle}
          size={size}
          stamp={edited.stamp}
          onPick={(stamp) => {
            onChange(
              arrows.map((arrow) =>
                arrow === edited ? { ...arrow, stamp } : arrow,
              ),
            );
            setEditing(null);
          }}
          onDelete={() => {
            onChange(arrows.filter((arrow) => arrow !== edited));
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </View>
  );
}

type ActPuppetProps = {
  index: number;
  puppet: RallyPuppet;
  spot: Spot;
  source: SharedValue<number>;
  target: SharedValue<number>;
  isSelected: boolean;
  isAimed: boolean;
  isLocked: boolean;
  onPress: () => void;
};

function ActPuppet({
  index,
  puppet,
  spot,
  source,
  target,
  isSelected,
  isAimed,
  isLocked,
  onPress,
}: ActPuppetProps) {
  const { i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const box = Math.max(56, spot.width, spot.height);
  const isLit = isSelected || isAimed;

  const lift = useAnimatedStyle(() => {
    const isSource = source.get() === index;
    const isTarget = target.get() === index;
    return {
      transform: [
        { translateY: withSpring(isSource ? -6 : 0, SNAP) },
        { scale: withSpring(isTarget ? 1.28 : isSource ? 1.12 : 1, SNAP) },
        { rotate: withSpring(isTarget ? "-7deg" : "0deg", SNAP) },
      ],
    };
  });
  const halo = useAnimatedStyle(() => {
    const isOn = isLit || source.get() === index || target.get() === index;
    return {
      opacity: withSpring(isOn ? 0.95 : 0, SNAP),
      transform: [{ scale: withSpring(isOn ? 1 : 0.6, SNAP) }],
    };
  });

  return (
    <Pressable
      role="button"
      testID={`rally-puppet-${puppet}`}
      aria-label={getRallyName(puppet, language)}
      aria-selected={isSelected}
      disabled={isLocked}
      onPress={onPress}
      style={{
        position: "absolute",
        left: spot.x - box / 2,
        top: spot.y - box / 2,
        width: box,
        height: box,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            width: box + 6,
            height: box + 6,
            borderRadius: box,
            borderWidth: 3,
            borderColor: isAimed ? ARROW : CURTAIN.gold,
            backgroundColor: "rgba(255, 240, 190, 0.45)",
          },
          halo,
        ]}
      />
      <Animated.View style={lift}>
        <PuppetFigure puppet={puppet} spot={spot} />
      </Animated.View>
    </Pressable>
  );
}

type RopeProps = {
  places: Spot[];
  source: SharedValue<number>;
  target: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
};

function Rope({ places, source, target, x, y }: RopeProps) {
  const rope = useAnimatedProps(() => {
    const from = source.get();
    if (from === -1 || (x.get() === 0 && y.get() === 0)) {
      return { d: "M0 0", opacity: 0 };
    }
    const start = places[from];
    const to = target.get();
    const endX = to === -1 ? x.get() : places[to].x;
    const endY = to === -1 ? y.get() : places[to].y;
    const dx = endX - start.x;
    const dy = endY - start.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const bend = Math.min(46, Math.max(28, length * 0.24));
    const controlX = (start.x + endX) / 2 + (dy / length) * bend;
    const controlY = (start.y + endY) / 2 - (dx / length) * bend;
    return {
      d: `M${start.x} ${start.y} Q${controlX} ${controlY} ${endX} ${endY}`,
      opacity: 1,
    };
  });
  const tip = useAnimatedProps(() => {
    const to = target.get();
    const isHidden = source.get() === -1 || (x.get() === 0 && y.get() === 0);
    return {
      cx: to === -1 ? x.get() : places[to].x,
      cy: to === -1 ? y.get() : places[to].y,
      r: to === -1 ? 11 : 15,
      opacity: isHidden ? 0 : 1,
    };
  });

  return (
    <Svg
      width="100%"
      height="100%"
      style={{ position: "absolute", pointerEvents: "none" }}
    >
      <AnimatedPath
        animatedProps={rope}
        stroke={ARROW_EDGE}
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
      />
      <AnimatedPath
        animatedProps={rope}
        stroke={ARROW}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <AnimatedCircle
        animatedProps={tip}
        fill={ARROW}
        stroke={ARROW_EDGE}
        strokeWidth={4}
      />
    </Svg>
  );
}
