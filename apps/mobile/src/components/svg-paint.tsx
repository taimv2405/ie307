import {
  LinearGradient,
  Path,
  type PathProps,
  RadialGradient,
  Stop,
} from "react-native-svg";

type StrokeProps = Omit<PathProps, "stroke" | "strokeWidth" | "color"> & {
  color: string;
  width: number;
};

/** A line with round ends, which most of the drawings are made of. */
export function Stroke({ color, width, ...props }: StrokeProps) {
  return (
    <Path
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      {...props}
    />
  );
}

type PaintStop = readonly [offset: number, color: string, opacity?: number];

type RampProps = {
  id: string;
  /** Heights in the drawing, not in the shape that is painted. */
  from: number;
  to: number;
  stops: readonly PaintStop[];
};

/** A gradient from one height to another, for a fill like `url(#id)`. */
export function Ramp({ id, from, to, stops }: RampProps) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1="0"
      y1={from}
      x2="0"
      y2={to}
    >
      {stops.map(([offset, color, opacity = 1]) => (
        <Stop
          key={offset}
          offset={offset}
          stopColor={color}
          stopOpacity={opacity}
        />
      ))}
    </LinearGradient>
  );
}

/**
 * Stops that turn to nothing so slowly that neither end shows as a line. The
 * color may change on the way to that of the water behind.
 */
export function fadeOut(
  color: string,
  { hold = 0.12, to = color } = {},
): PaintStop[] {
  return [
    [0, color],
    [hold, color],
    ...[0.3, 0.45, 0.6, 0.75, 0.88, 1]
      .filter((offset) => offset > hold)
      .map((offset): PaintStop => {
        const part = (offset - hold) / (1 - hold);
        return [
          offset,
          offset > 0.5 ? to : color,
          1 - part * part * (3 - 2 * part),
        ];
      }),
  ];
}

type GlowProps = { id: string; color: string; opacity: number };

/** Light for a circle: bright in the middle, with no edge. */
export function Glow({ id, color, opacity }: GlowProps) {
  return (
    <RadialGradient id={id}>
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((offset) => (
        <Stop
          key={offset}
          offset={offset}
          stopColor={color}
          stopOpacity={opacity * (1 - offset) ** 1.6}
        />
      ))}
    </RadialGradient>
  );
}
