import {
  BookMarked,
  BookOpen,
  Compass,
  GraduationCap,
  type LucideIcon,
  Mountain,
  ScanText,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
} from "lucide-react-native";

export type IntroSlideId = "climb" | "match" | "exam" | "study";

export type IntroHighlight = {
  id: string;
  icon: LucideIcon;
  labelKey:
    | "intro.slides.climb.highlights.trail.label"
    | "intro.slides.climb.highlights.games.label"
    | "intro.slides.climb.highlights.rank.label"
    | "intro.slides.match.highlights.fit.label"
    | "intro.slides.match.highlights.chat.label"
    | "intro.slides.match.highlights.bridge.label"
    | "intro.slides.exam.highlights.jlpt.label"
    | "intro.slides.exam.highlights.skills.label"
    | "intro.slides.exam.highlights.shadowing.label"
    | "intro.slides.study.highlights.ocr.label"
    | "intro.slides.study.highlights.lookup.label"
    | "intro.slides.study.highlights.cards.label";
  tipKey:
    | "intro.slides.climb.highlights.trail.tip"
    | "intro.slides.climb.highlights.games.tip"
    | "intro.slides.climb.highlights.rank.tip"
    | "intro.slides.match.highlights.fit.tip"
    | "intro.slides.match.highlights.chat.tip"
    | "intro.slides.match.highlights.bridge.tip"
    | "intro.slides.exam.highlights.jlpt.tip"
    | "intro.slides.exam.highlights.skills.tip"
    | "intro.slides.exam.highlights.shadowing.tip"
    | "intro.slides.study.highlights.ocr.tip"
    | "intro.slides.study.highlights.lookup.tip"
    | "intro.slides.study.highlights.cards.tip";
};

export type IntroSlide = {
  id: IntroSlideId;
  tabIndex: 0 | 1 | 2 | 3;
  icon: LucideIcon;
  eyebrowKey:
    | "intro.slides.climb.eyebrow"
    | "intro.slides.match.eyebrow"
    | "intro.slides.exam.eyebrow"
    | "intro.slides.study.eyebrow";
  titleKey:
    | "intro.slides.climb.title"
    | "intro.slides.match.title"
    | "intro.slides.exam.title"
    | "intro.slides.study.title";
  bodyKey:
    | "intro.slides.climb.body"
    | "intro.slides.match.body"
    | "intro.slides.exam.body"
    | "intro.slides.study.body";
  highlights: readonly IntroHighlight[];
};

/** Ordered left-to-right to match the real 5-tab bar: Ranking → Match → Exam → Study. */
export const INTRO_SLIDES: readonly IntroSlide[] = [
  {
    id: "climb",
    tabIndex: 0,
    icon: Mountain,
    eyebrowKey: "intro.slides.climb.eyebrow",
    titleKey: "intro.slides.climb.title",
    bodyKey: "intro.slides.climb.body",
    highlights: [
      {
        id: "trail",
        icon: Compass,
        labelKey: "intro.slides.climb.highlights.trail.label",
        tipKey: "intro.slides.climb.highlights.trail.tip",
      },
      {
        id: "games",
        icon: Swords,
        labelKey: "intro.slides.climb.highlights.games.label",
        tipKey: "intro.slides.climb.highlights.games.tip",
      },
      {
        id: "rank",
        icon: Trophy,
        labelKey: "intro.slides.climb.highlights.rank.label",
        tipKey: "intro.slides.climb.highlights.rank.tip",
      },
    ],
  },
  {
    id: "match",
    tabIndex: 1,
    icon: Users,
    eyebrowKey: "intro.slides.match.eyebrow",
    titleKey: "intro.slides.match.title",
    bodyKey: "intro.slides.match.body",
    highlights: [
      {
        id: "fit",
        icon: Users,
        labelKey: "intro.slides.match.highlights.fit.label",
        tipKey: "intro.slides.match.highlights.fit.tip",
      },
      {
        id: "chat",
        icon: Sparkles,
        labelKey: "intro.slides.match.highlights.chat.label",
        tipKey: "intro.slides.match.highlights.chat.tip",
      },
      {
        id: "bridge",
        icon: Compass,
        labelKey: "intro.slides.match.highlights.bridge.label",
        tipKey: "intro.slides.match.highlights.bridge.tip",
      },
    ],
  },
  {
    id: "exam",
    tabIndex: 2,
    icon: GraduationCap,
    eyebrowKey: "intro.slides.exam.eyebrow",
    titleKey: "intro.slides.exam.title",
    bodyKey: "intro.slides.exam.body",
    highlights: [
      {
        id: "jlpt",
        icon: GraduationCap,
        labelKey: "intro.slides.exam.highlights.jlpt.label",
        tipKey: "intro.slides.exam.highlights.jlpt.tip",
      },
      {
        id: "skills",
        icon: Trophy,
        labelKey: "intro.slides.exam.highlights.skills.label",
        tipKey: "intro.slides.exam.highlights.skills.tip",
      },
      {
        id: "shadowing",
        icon: Volume2,
        labelKey: "intro.slides.exam.highlights.shadowing.label",
        tipKey: "intro.slides.exam.highlights.shadowing.tip",
      },
    ],
  },
  {
    id: "study",
    tabIndex: 3,
    icon: BookMarked,
    eyebrowKey: "intro.slides.study.eyebrow",
    titleKey: "intro.slides.study.title",
    bodyKey: "intro.slides.study.body",
    highlights: [
      {
        id: "ocr",
        icon: ScanText,
        labelKey: "intro.slides.study.highlights.ocr.label",
        tipKey: "intro.slides.study.highlights.ocr.tip",
      },
      {
        id: "lookup",
        icon: Sparkles,
        labelKey: "intro.slides.study.highlights.lookup.label",
        tipKey: "intro.slides.study.highlights.lookup.tip",
      },
      {
        id: "cards",
        icon: BookOpen,
        labelKey: "intro.slides.study.highlights.cards.label",
        tipKey: "intro.slides.study.highlights.cards.tip",
      },
    ],
  },
];
