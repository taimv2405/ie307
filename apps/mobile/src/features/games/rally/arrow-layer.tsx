import {
  getRallyName,
  type RallyArrow,
  type RallyPuppet,
  type RallyStamp,
} from "@ie307/contracts";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { useMotionMs } from "@/lib/motion";

import {
  ACTION_ART,
  ARROW,
  ARROW_EDGE,
  CURTAIN,
  INK,
  PAPER,
} from "./rally-art";
import {
  type Curve,
  getCurve,
  placeLabels,
  type Size,
  type Spot,
} from "./stage-plan";

const THUMP = cubicBezier(0.5, 1.7, 0.6, 1);
const thump = {
  from: { opacity: 0, transform: [{ rotate: "-14deg" }, { scale: 1.9 }] },
  to: { opacity: 1, transform: [{ rotate: "0deg" }, { scale: 1 }] },
};

function toPath({ start, control, end }: Curve) {
  return `M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`;
}

function toHead({ control, end }: Curve) {
  const angle = Math.atan2(end.y - control.y, end.x - control.x);
  const wing = (turn: number) =>
    `${end.x - 15 * Math.cos(angle + turn)} ${end.y - 15 * Math.sin(angle + turn)}`;
  const tip = `${end.x + 5 * Math.cos(angle)} ${end.y + 5 * Math.sin(angle)}`;
  return `M${tip} L${wing(0.55)} L${wing(-0.55)} Z`;
}

export type LayerArrow = Pick<RallyArrow, "from" | "to"> & {
  action: RallyArrow["action"] | null;
  stamp: RallyStamp;
};

type ArrowLayerProps = {
  arrows: LayerArrow[];
  size: Size;
  spots: Record<RallyPuppet, Spot>;
  onPressLabel?: (index: number) => void;
};

export function ArrowLayer({
  arrows,
  size,
  spots,
  onPressLabel,
}: ArrowLayerProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const ms = useMotionMs();
  const curves = arrows.map(({ from, to }) =>
    getCurve(spots[from], spots[to], size),
  );
  const labels = placeLabels(curves, size);

  return (
    <View style={{ position: "absolute", ...size, pointerEvents: "box-none" }}>
      <Svg {...size} style={{ position: "absolute", pointerEvents: "none" }}>
        {curves.map((curve, index) => {
          const isOpen = arrows[index].action === null;
          return [
            <Path
              key={`edge-${index}`}
              d={toPath(curve)}
              stroke={ARROW_EDGE}
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
            />,
            <Path
              key={`edge-head-${index}`}
              d={toHead(curve)}
              fill={ARROW_EDGE}
              stroke={ARROW_EDGE}
              strokeWidth={5}
              strokeLinejoin="round"
            />,
            <Path
              key={`line-${index}`}
              d={toPath(curve)}
              stroke={ARROW}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={isOpen ? "2 10" : undefined}
              fill="none"
            />,
            <Path
              key={`head-${index}`}
              d={toHead(curve)}
              fill={ARROW}
              stroke={ARROW}
              strokeWidth={2}
              strokeLinejoin="round"
            />,
          ];
        })}
      </Svg>
      {arrows.map(({ from, to, action, stamp }, index) => {
        if (action === null) return null;
        const { x, y } = labels[index];
        const stampText = stamp === "not" ? t("games.rally.not") : `×${stamp}`;
        return (
          <Animated.View
            key={`${from}-${to}-${action}-${stamp}`}
            style={{
              position: "absolute",
              left: x - 28,
              top: y - 28,
              animationName: thump,
              animationDuration: ms(380),
              animationTimingFunction: THUMP,
              animationFillMode: "both",
            }}
          >
            <Pressable
              role="button"
              testID={`rally-arrow-${index}`}
              disabled={!onPressLabel}
              onPress={() => onPressLabel?.(index)}
              aria-label={t("games.rally.arrow", {
                from: getRallyName(from, language),
                action: t(`games.rally.actions.${action}`),
                to: getRallyName(to, language),
                stamp: stampText,
              })}
              className="h-14 w-14 items-center justify-center active:opacity-80"
            >
              <View
                style={{ backgroundColor: PAPER, borderColor: ARROW }}
                className="h-11 w-11 items-center justify-center rounded-full border-[3px]"
              >
                <Image
                  source={ACTION_ART[action]}
                  style={{ width: 26, height: 26 }}
                  contentFit="contain"
                />
              </View>
              {arrows.length > 1 && (
                <View
                  style={{ backgroundColor: INK }}
                  className="absolute left-0 top-0 h-5 w-5 items-center justify-center rounded-full"
                >
                  <Text
                    allowFontScaling={false}
                    className="text-[11px] font-black leading-4 text-white"
                  >
                    {index + 1}
                  </Text>
                </View>
              )}
              <View
                style={{
                  backgroundColor:
                    stamp === "not"
                      ? CURTAIN.main
                      : stamp === 1
                        ? PAPER
                        : CURTAIN.gold,
                  borderColor: INK,
                }}
                className="absolute -bottom-0.5 rounded-full border px-1.5"
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: stamp === "not" ? PAPER : INK }}
                  className="text-[11px] font-black leading-4"
                >
                  {stampText}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
