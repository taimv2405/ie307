import { type ReactNode, useId } from "react";
import {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
  Svg,
} from "react-native-svg";

import {
  CatfishRing,
  CrustRing,
  DragonRing,
  PortholeRing,
  RailsRing,
  RootsRing,
} from "./climb-rings";
import type { FrameExtra, FrameRing } from "./frames";
import { at, EDGE, every, FRAME_REACH, xy } from "./ring-points";

const RING = 52;

const PETALS = 14;
/** A flower-shaped outline with the avatar's circle cut out of it. */
const PETAL_PATH = (() => {
  const step = 360 / PETALS;
  const outline = every(PETALS)
    .map((angle) => `A9.4 9.4 0 0 1 ${xy(at(angle + step, 54))}`)
    .join("");
  return `M${xy(at(0, 54))}${outline}Z M0 -${EDGE}A${EDGE} ${EDGE} 0 1 0 0 ${EDGE}A${EDGE} ${EDGE} 0 1 0 0 -${EDGE}Z`;
})();

const RAY_PATH = every(30)
  .map((angle, index) => {
    const tip = at(angle, index % 2 ? 60 : 66);
    return `M${xy(at(angle - 6.6, 50))}L${xy(tip)}L${xy(at(angle + 6.6, 50))}Z`;
  })
  .join("");

const ROPE_PATH = every(26)
  .map((angle) => `M${xy(at(angle, 49.4))}L${xy(at(angle + 9, 56.6))}`)
  .join("");

const WAVES = every(20);

const LEAVES = [1, -1].flatMap((side) =>
  Array.from({ length: 9 }, (_, i) => {
    const angle = 180 - side * (14 + i * 17.5);
    return [
      { angle, reach: 56.5, turn: angle - side * 52 },
      { angle: angle - side * 6, reach: 50.5, turn: angle + side * 24 - 180 },
    ];
  }).flat(),
);

function RingShape({ ring, paint }: { ring: FrameRing; paint: string }) {
  const light = ring.colors[0];
  const dark = ring.colors[ring.colors.length - 1];

  switch (ring.kind) {
    case "band":
      return (
        <>
          <Circle r={RING} fill="none" stroke={paint} strokeWidth={6} />
          <Circle
            r={RING + 2.2}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.45}
            strokeWidth={0.8}
          />
        </>
      );
    case "beads":
      return (
        <>
          <Circle r={RING} fill="none" stroke={paint} strokeWidth={3.4} />
          {every(24).map((angle, index) => {
            const { x, y } = at(angle, RING);
            return (
              <Circle
                key={angle}
                cx={x}
                cy={y}
                r={index % 2 ? 2.4 : 3.6}
                fill={index % 2 ? light : dark}
                stroke="#ffffff"
                strokeOpacity={0.6}
                strokeWidth={0.7}
              />
            );
          })}
        </>
      );
    case "petals":
      return (
        <Path
          d={PETAL_PATH}
          fill={paint}
          fillRule="evenodd"
          stroke="#ffffff"
          strokeOpacity={0.55}
          strokeWidth={0.8}
        />
      );
    case "rope":
      return (
        <>
          <Circle r={53} fill="none" stroke={dark} strokeWidth={7} />
          <Path
            d={ROPE_PATH}
            stroke={light}
            strokeWidth={5.4}
            strokeLinecap="round"
          />
          <Circle
            r={56.8}
            fill="none"
            stroke="#000000"
            strokeOpacity={0.14}
            strokeWidth={0.9}
          />
        </>
      );
    case "waves":
      return (
        <>
          {WAVES.map((angle) => {
            const { x, y } = at(angle, 52);
            return (
              <G key={angle}>
                <Circle cx={x} cy={y} r={9} fill={dark} />
                <Circle cx={x} cy={y} r={6.6} fill={light} />
                <Circle cx={x} cy={y} r={4.4} fill={dark} />
                <Circle cx={x} cy={y} r={2.2} fill={light} />
              </G>
            );
          })}
          <Circle r={RING - 1} fill="none" stroke={dark} strokeWidth={3} />
        </>
      );
    case "leaves":
      return (
        <>
          <Circle r={52.5} fill="none" stroke={dark} strokeWidth={1.8} />
          {LEAVES.map(({ angle, reach, turn }) => {
            const { x, y } = at(angle, reach);
            return (
              <Ellipse
                key={`${angle}-${reach}`}
                rx={2.9}
                ry={7}
                fill={paint}
                stroke={dark}
                strokeWidth={0.5}
                transform={`translate(${xy({ x, y })}) rotate(${turn})`}
              />
            );
          })}
        </>
      );
    case "rays":
      return (
        <>
          <Path d={RAY_PATH} fill={paint} strokeLinejoin="round" />
          <Circle r={RING - 0.5} fill="none" stroke={dark} strokeWidth={4} />
          <Circle r={RING - 0.5} fill="none" stroke={light} strokeWidth={1.2} />
        </>
      );
    case "neon":
      return (
        <>
          {[
            [13, 0.14],
            [8.5, 0.24],
            [4.6, 1],
          ].map(([width, opacity]) => (
            <Circle
              key={width}
              r={RING + 0.5}
              fill="none"
              stroke={paint}
              strokeWidth={width}
              strokeOpacity={opacity}
            />
          ))}
          <Circle
            r={RING + 0.5}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.85}
            strokeWidth={1.1}
          />
        </>
      );
    case "crust":
      return <CrustRing paint={paint} />;
    case "porthole":
      return <PortholeRing paint={paint} />;
    case "dragon":
      return <DragonRing paint={paint} />;
    case "catfish":
      return <CatfishRing paint={paint} />;
    case "roots":
      return <RootsRing />;
    case "rails":
      return <RailsRing paint={paint} />;
  }
}

const PAPER = "M-3.4 0H3.4V7H-1.2V13H5V20H0.4V26L-5.4 20V13H-3.4Z";

function Extra({ extra }: { extra: FrameExtra }) {
  switch (extra) {
    case "catEars":
      return [-1, 1].map((side) => (
        <G key={side} transform={`scale(${side} 1)`}>
          <Path
            d="M11 -48L22 -73Q25 -78 29 -73L46 -29Z"
            fill="#f59a34"
            stroke="#d9771a"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <Path d="M20 -50L25.6 -66L37 -39Z" fill="#ffc9d6" />
        </G>
      ));
    case "bunnyEars":
      return [-1, 1].map((side) => (
        <G key={side} transform={`scale(${side} 1) rotate(16)`}>
          <Ellipse
            cx={4}
            cy={-60}
            rx={9.5}
            ry={20}
            fill="#ffffff"
            stroke="#ffb3cb"
            strokeWidth={1.4}
          />
          <Ellipse cx={4} cy={-60} rx={4.6} ry={14} fill="#ffc2d4" />
        </G>
      ));
    case "pandaEars":
      return [-1, 1].map((side) => (
        <G key={side}>
          <Circle cx={side * 36} cy={-43} r={15} fill="#23262d" />
          <Circle cx={side * 36} cy={-43} r={8} fill="#4a4f5c" />
        </G>
      ));
    case "paperStrips":
      return [140, 180, 220].map((angle) => {
        const { x, y } = at(angle, 51);
        return (
          <Path
            key={angle}
            d={PAPER}
            fill="#ffffff"
            stroke="#c9b48a"
            strokeWidth={0.8}
            strokeLinejoin="round"
            transform={`translate(${xy({ x, y })})`}
          />
        );
      });
  }
}

type RingSvgProps = { size: number; children: ReactNode };

/** 0 0 is the middle of the avatar, which is 100 wide in here. */
export function RingSvg({ size, children }: RingSvgProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${-FRAME_REACH} ${-FRAME_REACH} ${FRAME_REACH * 2} ${FRAME_REACH * 2}`}
    >
      {children}
    </Svg>
  );
}

type FrameRingProps = { ring: FrameRing; size: number; extra?: FrameExtra };

export function FrameRingArt({ ring, size, extra }: FrameRingProps) {
  // Several avatars share a page on the web, where SVG ids are global.
  const paintId = `ring${useId().replace(/\W/g, "")}`;
  const { colors } = ring;
  const isHanging = extra === "paperStrips";

  return (
    <RingSvg size={size}>
      <Defs>
        <LinearGradient
          id={paintId}
          gradientUnits="userSpaceOnUse"
          x1={-44}
          y1={-44}
          x2={44}
          y2={44}
        >
          {colors.map((color, index) => (
            <Stop
              key={color}
              offset={index / (colors.length - 1)}
              stopColor={color}
            />
          ))}
        </LinearGradient>
      </Defs>
      {extra && !isHanging && <Extra extra={extra} />}
      <RingShape ring={ring} paint={`url(#${paintId})`} />
      {extra && isHanging && <Extra extra={extra} />}
    </RingSvg>
  );
}
