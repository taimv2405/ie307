import {
  BookMarked,
  Camera,
  Check,
  GraduationCap,
  Heart,
  MessageCircle,
  Mic,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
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
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useAppColors } from "@/lib/theme/app-theme";

import type { IntroSlideId } from "./intro-slides";

const STAGE_HEIGHT = 246;

const stageEnter = {
  from: { opacity: 0, transform: [{ scale: 0.96 }, { translateY: 10 }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
};

const pulseRing = {
  "0%": { opacity: 0.55, transform: [{ scale: 0.85 }] },
  "75%": { opacity: 0.08, transform: [{ scale: 1.38 }] },
  "100%": { opacity: 0, transform: [{ scale: 1.46 }] },
};

const heartPulse = {
  "0%": { transform: [{ scale: 0.94 }] },
  "50%": { transform: [{ scale: 1.08 }] },
  "100%": { transform: [{ scale: 0.94 }] },
};

const scanSweep = {
  "0%": { transform: [{ translateY: 0 }], opacity: 0.85 },
  "50%": { transform: [{ translateY: 40 }], opacity: 1 },
  "100%": { transform: [{ translateY: 0 }], opacity: 0.85 },
};

const waveA = {
  "0%": { transform: [{ scaleY: 0.4 }] },
  "50%": { transform: [{ scaleY: 1 }] },
  "100%": { transform: [{ scaleY: 0.4 }] },
};

const waveB = {
  "0%": { transform: [{ scaleY: 0.95 }] },
  "50%": { transform: [{ scaleY: 0.38 }] },
  "100%": { transform: [{ scaleY: 0.95 }] },
};

// Clean dot-grid globe echoing the real Match screen's signature visual.
const GLOBE_DOTS = (() => {
  const dots: { cx: number; cy: number; r: number; opacity: number }[] = [];
  const centerX = 180;
  const centerY = 122;
  const radius = 74;
  for (let row = -6; row <= 6; row += 1) {
    const lat = (row / 7) * (Math.PI / 2);
    const y = centerY + Math.sin(lat) * radius * 0.92;
    const rowRadius = Math.cos(lat) * radius;
    const count = Math.max(5, Math.round(rowRadius / 5.4));
    for (let col = 0; col < count; col += 1) {
      const lon = ((col + 0.5) / count - 0.5) * Math.PI;
      const x = centerX + Math.sin(lon) * rowRadius;
      const depth = Math.cos(lon) * Math.cos(lat);
      dots.push({
        cx: x,
        cy: y,
        r: 1.3 + depth * 1.1,
        opacity: 0.2 + depth * 0.55,
      });
    }
  }
  return dots;
})();

type IntroArtworkProps = {
  slideId: IntroSlideId;
};

/** Detailed, theme-reactive hero illustration card tailored to each core feature of ie307. */
export function IntroArtwork({ slideId }: IntroArtworkProps) {
  const ms = useMotionMs();

  return (
    <Animated.View
      key={slideId}
      style={{
        height: STAGE_HEIGHT,
        animationName: stageEnter,
        animationDuration: ms(420),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
      className="w-full overflow-hidden rounded-[28px] border-2 border-border bg-card"
    >
      {slideId === "climb" && <ClimbHero />}
      {slideId === "match" && <MatchHero />}
      {slideId === "exam" && <ExamHero />}
      {slideId === "study" && <StudyHero />}
    </Animated.View>
  );
}

/** Slide 1: Scenic Mt. Fuji climb trail with stations, avatar badge & weekly XP chip. */
function ClimbHero() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const colors = useAppColors();

  return (
    <View
      style={{ height: STAGE_HEIGHT, padding: 14 }}
      className="w-full justify-between overflow-hidden bg-primary-container"
    >
      <Svg
        width="100%"
        height={STAGE_HEIGHT}
        viewBox="0 0 360 246"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1">
            <Stop
              offset="0%"
              stopColor={colors.primaryContainer}
              stopOpacity="0.95"
            />
            <Stop
              offset="65%"
              stopColor={colors.secondary}
              stopOpacity="0.72"
            />
            <Stop offset="100%" stopColor={colors.card} stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id="heroFujiLeft" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.96" />
            <Stop offset="100%" stopColor={colors.chart3} stopOpacity="0.82" />
          </LinearGradient>
          <LinearGradient id="heroFujiRight" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={colors.chart2} stopOpacity="0.9" />
            <Stop offset="100%" stopColor={colors.chart1} stopOpacity="0.65" />
          </LinearGradient>
        </Defs>

        {/* Pastel sky backdrop */}
        <Rect x="-120" y="0" width="600" height="246" fill="url(#heroSky)" />

        {/* Concentric sun glow */}
        <Circle cx="290" cy="76" r="42" fill={colors.card} fillOpacity="0.45" />
        <Circle
          cx="290"
          cy="76"
          r="25"
          fill={colors.warmContainer}
          fillOpacity="0.92"
        />

        {/* Stylized clouds */}
        <Rect
          x="22"
          y="78"
          width="66"
          height="16"
          rx="8"
          fill={colors.card}
          fillOpacity="0.88"
        />
        <Rect
          x="42"
          y="69"
          width="34"
          height="14"
          rx="7"
          fill={colors.card}
          fillOpacity="0.95"
        />
        <Rect
          x="252"
          y="118"
          width="74"
          height="14"
          rx="7"
          fill={colors.card}
          fillOpacity="0.8"
        />

        {/* Distant pastel ridge */}
        <Path
          d="M -12 246 L 68 150 Q 84 134 100 150 L 178 246 Z"
          fill={colors.chart1}
          fillOpacity="0.34"
        />
        <Path
          d="M 218 246 L 288 160 Q 302 146 316 160 L 374 246 Z"
          fill={colors.chart1}
          fillOpacity="0.3"
        />

        {/* Iconic Mt. Fuji with shaded facets */}
        <Path
          d="M 52 246 L 154 78 Q 180 58 206 78 L 310 246 Z"
          fill="url(#heroFujiLeft)"
        />
        <Path
          d="M 180 68 Q 194 68 206 78 L 310 246 L 180 246 Z"
          fill="url(#heroFujiRight)"
        />

        {/* Crisp snow cap */}
        <Path
          d="M 154 78 Q 180 58 206 78 L 226 110 L 208 101 L 194 114 L 180 100 L 166 114 L 152 101 L 134 110 Z"
          fill={colors.card}
          fillOpacity="0.98"
        />

        {/* Winding station trail centered nicely inside the mountain */}
        <Path
          d="M 186 226 C 216 206, 222 182, 198 164 C 172 146, 152 138, 180 106"
          fill="none"
          stroke={colors.card}
          strokeWidth="4"
          strokeDasharray="7 7"
          strokeLinecap="round"
        />

        {/* Completed stations */}
        <Circle
          cx="198"
          cy="214"
          r="7"
          fill={colors.success}
          stroke={colors.card}
          strokeWidth="3"
        />
        <Circle
          cx="202"
          cy="168"
          r="7.5"
          fill={colors.success}
          stroke={colors.card}
          strokeWidth="3"
        />

        {/* Active summit station glow */}
        <Circle
          cx="180"
          cy="106"
          r="15"
          fill={colors.warmContainer}
          fillOpacity="0.6"
        />
        <Circle
          cx="180"
          cy="106"
          r="8.5"
          fill={colors.warm}
          stroke={colors.card}
          strokeWidth="3"
        />
      </Svg>

      {/* Top row: user climb pill + XP badge */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 rounded-full border border-border bg-card py-1 pl-1.5 pr-3">
          <UserAvatar
            name={user?.name ?? "You"}
            avatarUrl={user?.avatarUrl ?? null}
            look={user?.look ?? null}
            size={24}
          />
          <Text className="text-[11px] font-extrabold text-foreground">
            {t("climb.floors.fuji")} ·{" "}
            {t("climb.state.current", { station: 3 })}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
          <Icon as={Trophy} size={13} className="text-primary" />
          <Text className="text-[11px] font-black text-foreground">
            #1 · +40
          </Text>
        </View>
      </View>

      {/* Bottom row: solid crisp games pill away from trail */}
      <View className="flex-row items-center justify-start">
        <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
          <Icon as={Swords} size={12} className="text-primary" />
          <Text className="text-[10px] font-extrabold text-foreground">
            Shiritori · Hunt · Stones
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Slide 2: Dotted Match globe + Milky Way connection between you and a study partner. */
function MatchHero() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View
      style={{ height: STAGE_HEIGHT, padding: 14 }}
      className="w-full justify-between overflow-hidden bg-secondary"
    >
      {/* Background dotted globe + connecting Milky Way arc */}
      <Svg
        width="100%"
        height={STAGE_HEIGHT}
        viewBox="0 0 360 246"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={180}
          cy={122}
          r={78}
          fill={colors.primaryContainer}
          fillOpacity={0.55}
        />
        {GLOBE_DOTS.map((dot, index) => (
          <Circle
            key={index}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            fill={colors.primary}
            fillOpacity={dot.opacity}
          />
        ))}
        <Path
          d="M 92 128 Q 180 42 268 128"
          fill="none"
          stroke={colors.primary}
          strokeWidth="2.6"
          strokeDasharray="6 6"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </Svg>

      {/* Top row: online status pill + chat icon */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
          <View className="h-2 w-2 rounded-full bg-success" />
          <Text className="text-[11px] font-extrabold text-foreground">
            {t("nav.match")} · 12 online
          </Text>
        </View>
        <View className="h-8 w-8 items-center justify-center rounded-full border border-border bg-card">
          <Icon as={MessageCircle} size={15} className="text-primary" />
        </View>
      </View>

      {/* Middle row: two learner cards linked across the globe */}
      <View className="flex-row items-center justify-center gap-3">
        <View className="w-[114px] items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-2.5">
          <View className="rounded-full border-2 border-primary p-0.5">
            <UserAvatar
              name={user?.name ?? "You"}
              avatarUrl={user?.avatarUrl ?? null}
              look={user?.look ?? null}
              size={32}
            />
          </View>
          <Text
            numberOfLines={1}
            className="text-xs font-extrabold text-foreground"
          >
            {t("games.stones.you")} · N5
          </Text>
          <View className="rounded-full bg-primary-container px-2 py-0.5">
            <Text className="text-[10px] font-bold text-primary-container-foreground">
              こんにちは！
            </Text>
          </View>
        </View>

        <Animated.View
          style={{
            animationName: heartPulse,
            animationDuration: ms(2000),
            animationIterationCount: "infinite",
            animationTimingFunction: LUCIAN_EASE,
          }}
          className="h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-primary"
        >
          <Icon
            as={Heart}
            size={17}
            strokeWidth={2.5}
            className="text-primary-foreground"
          />
        </Animated.View>

        <View className="w-[114px] items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-2.5">
          <View
            style={{ width: 40, height: 40, borderRadius: 20 }}
            className="items-center justify-center border-2 border-success bg-success-container"
          >
            <Text className="text-sm font-black text-success">H</Text>
          </View>
          <Text
            numberOfLines={1}
            className="text-xs font-extrabold text-foreground"
          >
            Haru · N4
          </Text>
          <View className="rounded-full bg-secondary px-2 py-0.5">
            <Text className="text-[10px] font-bold text-primary">
              Chào bạn!
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom row: clean non-overlapping filter tags */}
      <View className="flex-row items-center justify-center gap-2">
        <View className="flex-row items-center gap-1 rounded-full border border-border bg-card px-3 py-1">
          <Icon as={Users} size={11} className="text-primary" />
          <Text className="text-[10px] font-bold text-muted-foreground">
            {t("intro.mock.match.anyLevel")}
          </Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-full border border-border bg-card px-3 py-1">
          <Icon as={Sparkles} size={11} className="text-primary" />
          <Text className="text-[10px] font-bold text-muted-foreground">
            {t("intro.mock.match.anyInterest")}
          </Text>
        </View>
      </View>
    </View>
  );
}

const EXAM_SKILLS = [
  { key: "vocab", pct: 88 },
  { key: "grammar", pct: 76 },
  { key: "reading", pct: 94 },
] as const;

const WAVE_BARS = [14, 28, 18, 34, 22, 30, 16] as const;

/** Slide 3: JLPT skill mastery card + a live waveform for repeating sentences. */
function ExamHero() {
  const { t } = useTranslation();
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View
      style={{
        height: STAGE_HEIGHT,
        paddingHorizontal: 14,
        paddingVertical: 16,
      }}
      className="w-full flex-row items-center justify-center gap-3 overflow-hidden bg-secondary"
    >
      {/* Left: JLPT Mock & Skill Breakdown Card */}
      <View className="flex-1 gap-3 rounded-2xl border border-border bg-card p-3.5">
        <View className="flex-row items-center gap-2">
          <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary-container">
            <Icon
              as={GraduationCap}
              size={16}
              className="text-primary-container-foreground"
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-black text-foreground">
              JLPT N5–N1
            </Text>
            <Text
              numberOfLines={1}
              className="text-[10px] font-semibold text-muted-foreground"
            >
              {t("intro.mock.exam.paperTitle")}
            </Text>
          </View>
        </View>

        {/* Circular SVG score ring + skill progress bars */}
        <View className="flex-row items-center gap-3">
          <View className="h-14 w-14 items-center justify-center">
            <Svg width={56} height={56} viewBox="0 0 56 56">
              <Circle
                cx={28}
                cy={28}
                r={22}
                fill="none"
                stroke={colors.muted}
                strokeWidth={5.5}
              />
              <Circle
                cx={28}
                cy={28}
                r={22}
                fill="none"
                stroke={colors.primary}
                strokeWidth={5.5}
                strokeDasharray="124 138"
                strokeLinecap="round"
                rotation={-90}
                origin="28, 28"
              />
            </Svg>
            <Text className="absolute text-xs font-black text-foreground">
              92%
            </Text>
          </View>

          <View className="flex-1 gap-1.5">
            {EXAM_SKILLS.map((skill, idx) => (
              <View key={skill.key} className="gap-0.5">
                <View className="flex-row justify-between">
                  <Text className="text-[10px] font-bold text-muted-foreground">
                    {t(`intro.mock.exam.${skill.key}`)}
                  </Text>
                  <Text className="text-[10px] font-extrabold text-primary">
                    {skill.pct}%
                  </Text>
                </View>
                <View className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <View
                    style={{
                      width: `${skill.pct}%`,
                      backgroundColor:
                        idx === 2 ? colors.primary : colors.chart2,
                    }}
                    className="h-full rounded-full"
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Right: waveform of a repeated sentence */}
      <View className="w-[104px] items-center gap-3 rounded-2xl border border-border bg-card px-2.5 py-4">
        <View className="items-center justify-center">
          <Animated.View
            style={{
              position: "absolute",
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primaryContainer,
              animationName: pulseRing,
              animationDuration: ms(2200),
              animationIterationCount: "infinite",
              animationTimingFunction: LUCIAN_EASE,
            }}
          />
          <View className="h-11 w-11 items-center justify-center rounded-full bg-primary">
            <Icon as={Mic} size={19} className="text-primary-foreground" />
          </View>
        </View>

        <View className="h-9 flex-row items-center gap-1">
          {WAVE_BARS.map((height, index) => (
            <Animated.View
              key={index}
              style={{
                width: 4,
                height,
                borderRadius: 99,
                backgroundColor:
                  index % 2 === 0 ? colors.primary : colors.chart2,
                animationName: index % 2 === 0 ? waveA : waveB,
                animationDuration: ms(1050 + index * 110),
                animationIterationCount: "infinite",
                animationTimingFunction: LUCIAN_EASE,
              }}
            />
          ))}
        </View>

        <View className="flex-row items-center gap-1 rounded-full bg-success-container px-2.5 py-1">
          <Icon as={Check} size={11} strokeWidth={3} className="text-success" />
          <Text className="text-[10px] font-extrabold text-success">Clear</Text>
        </View>
      </View>
    </View>
  );
}

/** Slide 4: Camera OCR scanner over a Japanese passage + instant lookup & flashcard pill. */
function StudyHero() {
  const { t } = useTranslation();
  const colors = useAppColors();
  const ms = useMotionMs();

  return (
    <View
      style={{ height: STAGE_HEIGHT, padding: 14 }}
      className="w-full justify-between overflow-hidden bg-secondary"
    >
      {/* Top row: OCR camera badge + status pill */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
          <Icon as={Camera} size={13} className="text-primary" />
          <Text className="text-[11px] font-extrabold text-foreground">
            OCR · JP / EN
          </Text>
        </View>
        <View className="rounded-full bg-success-container px-2.5 py-1">
          <Text className="text-[10px] font-extrabold text-success">
            {t("intro.mock.study.readingTitle")}
          </Text>
        </View>
      </View>

      {/* Main OCR Japanese reading card with crisp 4-corner native viewfinder brackets */}
      <View className="w-full overflow-hidden rounded-2xl border-2 border-border bg-card p-3">
        <View
          style={{ height: 82 }}
          className="relative items-center justify-center overflow-hidden rounded-xl bg-background px-5"
        >
          {/* 4 exact corner viewfinder brackets */}
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              width: 14,
              height: 14,
              borderTopWidth: 2.5,
              borderLeftWidth: 2.5,
              borderTopLeftRadius: 5,
              borderColor: colors.primary,
            }}
          />
          <View
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              width: 14,
              height: 14,
              borderTopWidth: 2.5,
              borderRightWidth: 2.5,
              borderTopRightRadius: 5,
              borderColor: colors.primary,
            }}
          />
          <View
            style={{
              position: "absolute",
              bottom: 8,
              left: 8,
              width: 14,
              height: 14,
              borderBottomWidth: 2.5,
              borderLeftWidth: 2.5,
              borderBottomLeftRadius: 5,
              borderColor: colors.primary,
            }}
          />
          <View
            style={{
              position: "absolute",
              bottom: 8,
              right: 8,
              width: 14,
              height: 14,
              borderBottomWidth: 2.5,
              borderRightWidth: 2.5,
              borderBottomRightRadius: 5,
              borderColor: colors.primary,
            }}
          />

          <View className="flex-row flex-wrap items-end justify-center gap-1.5">
            <View className="items-center">
              <Text className="text-[9px] font-bold text-primary">
                にほんご
              </Text>
              <View
                style={{ backgroundColor: colors.wordLearning }}
                className="rounded-md px-2 py-0.5"
              >
                <Text className="text-sm font-black text-foreground">
                  日本語
                </Text>
              </View>
            </View>
            <Text className="pb-0.5 text-sm font-bold text-foreground">の</Text>
            <View className="items-center">
              <Text className="text-[9px] font-bold text-warm">ものがたり</Text>
              <View
                style={{ backgroundColor: colors.wordUnknown }}
                className="rounded-md px-2 py-0.5"
              >
                <Text className="text-sm font-black text-foreground">物語</Text>
              </View>
            </View>
            <Text className="pb-0.5 text-sm font-bold text-foreground">
              を読む。
            </Text>
          </View>

          {/* Smooth laser sweep neatly constrained inside the brackets */}
          <Animated.View
            style={{
              position: "absolute",
              left: 14,
              right: 14,
              top: 14,
              height: 14,
              animationName: scanSweep,
              animationDuration: ms(2400),
              animationIterationCount: "infinite",
              animationTimingFunction: LUCIAN_EASE,
            }}
          >
            <View
              style={{ backgroundColor: colors.primary }}
              className="h-0.5 w-full opacity-90"
            />
            <View
              style={{
                backgroundColor: colors.primaryContainer,
                opacity: 0.32,
              }}
              className="h-3 w-full"
            />
          </Animated.View>
        </View>
      </View>

      {/* Bottom row: lookup hint + save card pill */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 rounded-full border border-border bg-card px-3 py-1.5">
          <Text
            numberOfLines={1}
            className="text-[10px] font-bold text-muted-foreground"
          >
            {t("intro.mock.study.tapWord")}
          </Text>
        </View>
        <View className="flex-row items-center gap-1 rounded-full bg-primary px-3 py-1.5">
          <Icon as={BookMarked} size={11} className="text-primary-foreground" />
          <Text className="text-[10px] font-extrabold text-primary-foreground">
            +1 Card
          </Text>
        </View>
      </View>
    </View>
  );
}
