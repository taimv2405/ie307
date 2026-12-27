import {
  BookMarked,
  Camera,
  Check,
  GraduationCap,
  Heart,
  Mic,
  Mountain,
  Sparkles,
  Trophy,
} from "lucide-react-native";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useAppColors } from "@/lib/theme/app-theme";

import type { IntroSlideId } from "./intro-slides";

const floatSlow = {
  "0%": { transform: [{ translateY: 0 }] },
  "50%": { transform: [{ translateY: -8 }] },
  "100%": { transform: [{ translateY: 0 }] },
};

const floatReverse = {
  "0%": { transform: [{ translateY: 0 }] },
  "50%": { transform: [{ translateY: 7 }] },
  "100%": { transform: [{ translateY: 0 }] },
};

const pulseGlow = {
  "0%": { opacity: 0.45, transform: [{ scale: 0.96 }] },
  "50%": { opacity: 0.95, transform: [{ scale: 1.06 }] },
  "100%": { opacity: 0.45, transform: [{ scale: 0.96 }] },
};

const scanSweep = {
  "0%": { transform: [{ translateY: -22 }], opacity: 0.85 },
  "50%": { transform: [{ translateY: 36 }], opacity: 1 },
  "100%": { transform: [{ translateY: -22 }], opacity: 0.85 },
};

const wavePulseA = {
  "0%": { transform: [{ scaleY: 0.45 }] },
  "50%": { transform: [{ scaleY: 1 }] },
  "100%": { transform: [{ scaleY: 0.45 }] },
};

const wavePulseB = {
  "0%": { transform: [{ scaleY: 0.95 }] },
  "50%": { transform: [{ scaleY: 0.4 }] },
  "100%": { transform: [{ scaleY: 0.95 }] },
};

const cardSwayLeft = {
  "0%": { transform: [{ rotate: "-6deg" }, { translateY: 0 }] },
  "50%": { transform: [{ rotate: "-3deg" }, { translateY: -5 }] },
  "100%": { transform: [{ rotate: "-6deg" }, { translateY: 0 }] },
};

const cardSwayRight = {
  "0%": { transform: [{ rotate: "6deg" }, { translateY: 0 }] },
  "50%": { transform: [{ rotate: "3deg" }, { translateY: 5 }] },
  "100%": { transform: [{ rotate: "6deg" }, { translateY: 0 }] },
};

const popIn = {
  from: { opacity: 0, transform: [{ scale: 0.88 }, { translateY: 14 }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
};

type IntroArtworkProps = {
  slideId: IntroSlideId;
  active: boolean;
};

/** Theme-reactive animated vector stage for each onboarding slide. */
export function IntroArtwork({ slideId, active }: IntroArtworkProps) {
  const ms = useMotionMs();

  return (
    <Animated.View
      key={`${slideId}-${active ? "on" : "off"}`}
      style={
        active
          ? {
              animationName: popIn,
              animationDuration: ms(520),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "both",
            }
          : undefined
      }
      className="h-56 w-full items-center justify-center overflow-hidden rounded-[26px] border border-border bg-secondary/55"
    >
      {slideId === "climb" && <ClimbArtwork active={active} />}
      {slideId === "study" && <StudyArtwork active={active} />}
      {slideId === "exam" && <ExamArtwork active={active} />}
      {slideId === "match" && <MatchArtwork active={active} />}
    </Animated.View>
  );
}

function ClimbArtwork({ active }: { active: boolean }) {
  const colors = useAppColors();
  const ms = useMotionMs();
  const loopMs = active ? ms(3000) : 0;

  return (
    <View className="h-full w-full items-center justify-center">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 220"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <LinearGradient id="fujiSky" x1="0" y1="0" x2="0" y2="1">
            <Stop
              offset="0%"
              stopColor={colors.primaryContainer}
              stopOpacity="0.95"
            />
            <Stop offset="100%" stopColor={colors.card} stopOpacity="0.2" />
          </LinearGradient>
          <LinearGradient id="fujiPeak" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.92" />
            <Stop offset="100%" stopColor={colors.chart3} stopOpacity="0.7" />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="320" height="220" fill="url(#fujiSky)" />

        {/* Soft sun / moon halo */}
        <Circle cx="248" cy="56" r="34" fill={colors.card} fillOpacity="0.65" />
        <Circle
          cx="248"
          cy="56"
          r="21"
          fill={colors.warmContainer}
          fillOpacity="0.95"
        />

        {/* Soft clouds */}
        <Rect
          x="26"
          y="46"
          width="68"
          height="18"
          rx="9"
          fill={colors.card}
          fillOpacity="0.82"
        />
        <Rect
          x="52"
          y="38"
          width="36"
          height="14"
          rx="7"
          fill={colors.card}
          fillOpacity="0.88"
        />
        <Rect
          x="212"
          y="96"
          width="74"
          height="16"
          rx="8"
          fill={colors.card}
          fillOpacity="0.72"
        />

        {/* Back mountain ridge */}
        <Path
          d="M -10 220 L 62 126 Q 74 112 88 126 L 164 220 Z"
          fill={colors.chart1}
          fillOpacity="0.4"
        />

        {/* Main Mt. Fuji silhouette */}
        <Path
          d="M 48 220 L 138 82 Q 160 66 182 82 L 274 220 Z"
          fill="url(#fujiPeak)"
        />
        {/* Snow cap */}
        <Path
          d="M 138 82 Q 160 66 182 82 L 198 107 L 182 100 L 170 112 L 158 100 L 146 112 L 134 102 L 122 107 Z"
          fill={colors.card}
          fillOpacity="0.96"
        />

        {/* Winding climb path with stations */}
        <Path
          d="M 106 202 C 130 184, 188 178, 174 152 C 160 128, 134 128, 160 98"
          fill="none"
          stroke={colors.card}
          strokeWidth="3.5"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
        <Circle
          cx="114"
          cy="195"
          r="6"
          fill={colors.success}
          stroke={colors.card}
          strokeWidth="2.5"
        />
        <Circle
          cx="173"
          cy="154"
          r="6.5"
          fill={colors.success}
          stroke={colors.card}
          strokeWidth="2.5"
        />
        <Circle
          cx="160"
          cy="98"
          r="8"
          fill={colors.warm}
          stroke={colors.card}
          strokeWidth="3"
        />
      </Svg>

      {/* Floating summit trophy badge */}
      <Animated.View
        style={{
          position: "absolute",
          top: 22,
          right: 26,
          animationName: floatSlow,
          animationDuration: loopMs,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5"
      >
        <Icon as={Trophy} size={14} className="text-primary" />
        <Text className="text-xs font-extrabold text-foreground">+40 XP</Text>
      </Animated.View>

      {/* Floating station chip */}
      <Animated.View
        style={{
          position: "absolute",
          bottom: 18,
          left: 20,
          animationName: floatReverse,
          animationDuration: active ? ms(3400) : 0,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2"
      >
        <View className="h-7 w-7 items-center justify-center rounded-xl bg-primary-container">
          <Icon
            as={Mountain}
            size={15}
            className="text-primary-container-foreground"
          />
        </View>
        <View>
          <Text className="text-[11px] font-extrabold text-foreground">
            Mt. Fuji
          </Text>
          <Text className="text-[10px] font-semibold text-muted-foreground">
            Station 3 · #1
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

function StudyArtwork({ active }: { active: boolean }) {
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View className="h-full w-full items-center justify-center px-6">
      {/* Main OCR & Reading mini card */}
      <View className="w-full max-w-[250px] overflow-hidden rounded-2xl border border-border bg-card p-3.5">
        <View className="mb-2.5 flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full bg-primary" />
            <Text className="text-[11px] font-extrabold text-primary">
              OCR · JP / EN
            </Text>
          </View>
          <View className="rounded-full bg-success-container px-2 py-0.5">
            <Text className="text-[10px] font-extrabold text-success">
              Auto-split
            </Text>
          </View>
        </View>

        {/* Japanese reading sentence with highlighted tokens */}
        <View className="gap-2">
          <View className="flex-row flex-wrap items-center gap-1.5">
            <View
              style={{ backgroundColor: colors.wordLearning }}
              className="rounded-md px-1.5 py-0.5"
            >
              <Text className="text-sm font-extrabold text-foreground">
                日本語
              </Text>
            </View>
            <Text className="text-sm font-bold text-foreground">の</Text>
            <View
              style={{ backgroundColor: colors.wordUnknown }}
              className="rounded-md px-1.5 py-0.5"
            >
              <Text className="text-sm font-extrabold text-foreground">
                物語
              </Text>
            </View>
            <Text className="text-sm font-bold text-foreground">を読む。</Text>
          </View>

          <View className="h-2 w-11/12 rounded-full bg-muted" />
          <View className="h-2 w-3/4 rounded-full bg-muted" />
        </View>

        {/* Animated OCR laser scan bar */}
        <Animated.View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 56,
            height: 28,
            animationName: scanSweep,
            animationDuration: active ? ms(2600) : 0,
            animationIterationCount: "infinite",
            animationTimingFunction: LUCIAN_EASE,
          }}
        >
          <View
            style={{ backgroundColor: colors.primary }}
            className="h-0.5 w-full opacity-90"
          />
          <View
            style={{ backgroundColor: colors.primaryContainer }}
            className="h-6 w-full opacity-35"
          />
        </Animated.View>
      </View>

      {/* Floating camera badge */}
      <Animated.View
        style={{
          position: "absolute",
          top: 18,
          left: 20,
          animationName: floatSlow,
          animationDuration: active ? ms(2800) : 0,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="h-11 w-11 items-center justify-center rounded-2xl border border-border bg-card"
      >
        <Icon as={Camera} size={20} className="text-primary" />
      </Animated.View>

      {/* Floating flashcard saved pill */}
      <Animated.View
        style={{
          position: "absolute",
          bottom: 16,
          right: 18,
          animationName: floatReverse,
          animationDuration: active ? ms(3100) : 0,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5"
      >
        <Icon as={BookMarked} size={14} className="text-primary" />
        <Text className="text-[11px] font-extrabold text-foreground">
          +1 Card
        </Text>
      </Animated.View>
    </View>
  );
}

const JLPT_BARS = [
  { label: "N5", height: 34, delay: 0 },
  { label: "N4", height: 48, delay: 90 },
  { label: "N3", height: 64, delay: 180 },
  { label: "N2", height: 78, delay: 270 },
  { label: "N1", height: 92, delay: 360 },
] as const;

const WAVE_HEIGHTS = [14, 26, 20, 32, 18, 28, 15] as const;

function ExamArtwork({ active }: { active: boolean }) {
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View className="h-full w-full flex-row items-center justify-center gap-3.5 px-5">
      {/* JLPT Skill Bars Card */}
      <View className="flex-1 rounded-2xl border border-border bg-card p-3.5">
        <View className="mb-2 flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Icon as={GraduationCap} size={15} className="text-primary" />
            <Text className="text-xs font-extrabold text-foreground">JLPT</Text>
          </View>
          <View className="rounded-full bg-primary-container px-2 py-0.5">
            <Text className="text-[10px] font-extrabold text-primary-container-foreground">
              92%
            </Text>
          </View>
        </View>

        <View className="h-24 flex-row items-end justify-between gap-2 pt-2">
          {JLPT_BARS.map((bar, index) => (
            <View key={bar.label} className="flex-1 items-center gap-1">
              <View className="h-[92px] w-full justify-end overflow-hidden rounded-lg bg-muted">
                <Animated.View
                  style={{
                    width: "100%",
                    height: active ? bar.height : 12,
                    borderRadius: 8,
                    backgroundColor:
                      index >= 3 ? colors.primary : colors.chart2,
                    transitionProperty: "height",
                    transitionDuration: ms(650),
                    transitionDelay: ms(bar.delay),
                    transitionTimingFunction: LUCIAN_SPRING,
                  }}
                />
              </View>
              <Text className="text-[10px] font-extrabold text-muted-foreground">
                {bar.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Speaking Waveform Mini Card */}
      <Animated.View
        style={{
          animationName: floatSlow,
          animationDuration: active ? ms(3200) : 0,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="w-28 items-center gap-2.5 rounded-2xl border border-border bg-card p-3"
      >
        <View className="h-10 w-10 items-center justify-center rounded-full bg-primary">
          <Icon as={Mic} size={18} className="text-primary-foreground" />
        </View>
        <View className="h-9 flex-row items-center gap-1">
          {WAVE_HEIGHTS.map((height, index) => (
            <Animated.View
              key={index}
              style={{
                width: 4,
                height,
                borderRadius: 99,
                backgroundColor:
                  index % 2 === 0 ? colors.primary : colors.chart2,
                animationName: index % 2 === 0 ? wavePulseA : wavePulseB,
                animationDuration: active ? ms(1100 + index * 120) : 0,
                animationIterationCount: "infinite",
                animationTimingFunction: LUCIAN_EASE,
              }}
            />
          ))}
        </View>
        <View className="flex-row items-center gap-1 rounded-full bg-success-container px-2 py-0.5">
          <Icon as={Check} size={10} strokeWidth={3} className="text-success" />
          <Text className="text-[10px] font-extrabold text-success">Clear</Text>
        </View>
      </Animated.View>
    </View>
  );
}

function MatchArtwork({ active }: { active: boolean }) {
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View className="h-full w-full items-center justify-center">
      {/* Connecting SVG Milky Way arc */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 220"
        style={{ position: "absolute" }}
      >
        <Path
          d="M 78 112 Q 160 44 242 112"
          fill="none"
          stroke={colors.primary}
          strokeWidth="3"
          strokeDasharray="6 6"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        <Circle
          cx="160"
          cy="78"
          r="24"
          fill={colors.primaryContainer}
          fillOpacity="0.65"
        />
      </Svg>

      <View className="flex-row items-center justify-center gap-5">
        {/* Left Learner Card */}
        <Animated.View
          style={{
            animationName: cardSwayLeft,
            animationDuration: active ? ms(3400) : 0,
            animationIterationCount: "infinite",
            animationTimingFunction: LUCIAN_EASE,
          }}
          className="w-28 items-center gap-1.5 rounded-2xl border border-border bg-card p-3"
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-container">
            <Text className="text-base font-black text-primary-container-foreground">
              A
            </Text>
          </View>
          <Text className="text-xs font-extrabold text-foreground">
            An · N4
          </Text>
          <View className="rounded-full bg-secondary px-2 py-0.5">
            <Text className="text-[10px] font-bold text-primary">
              こんにちは！
            </Text>
          </View>
        </Animated.View>

        {/* Pulsing Center Match Heart */}
        <Animated.View
          style={{
            animationName: pulseGlow,
            animationDuration: active ? ms(2200) : 0,
            animationIterationCount: "infinite",
            animationTimingFunction: LUCIAN_EASE,
          }}
          className="z-10 -mx-3 h-11 w-11 items-center justify-center rounded-full border-2 border-card bg-primary"
        >
          <Icon
            as={Heart}
            size={18}
            strokeWidth={2.4}
            className="text-primary-foreground"
          />
        </Animated.View>

        {/* Right Learner Card */}
        <Animated.View
          style={{
            animationName: cardSwayRight,
            animationDuration: active ? ms(3400) : 0,
            animationIterationCount: "infinite",
            animationTimingFunction: LUCIAN_EASE,
          }}
          className="w-28 items-center gap-1.5 rounded-2xl border border-border bg-card p-3"
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-success-container">
            <Text className="text-base font-black text-success">H</Text>
          </View>
          <Text className="text-xs font-extrabold text-foreground">
            Haru · N3
          </Text>
          <View className="rounded-full bg-secondary px-2 py-0.5">
            <Text className="text-[10px] font-bold text-primary">
              Chào bạn!
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Bottom floating bridge badge */}
      <Animated.View
        style={{
          position: "absolute",
          bottom: 14,
          animationName: floatReverse,
          animationDuration: active ? ms(3000) : 0,
          animationIterationCount: "infinite",
          animationTimingFunction: LUCIAN_EASE,
        }}
        className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1"
      >
        <Icon as={Sparkles} size={13} className="text-primary" />
        <Text className="text-[11px] font-extrabold text-foreground">
          Match · Chat · Game
        </Text>
      </Animated.View>
    </View>
  );
}
