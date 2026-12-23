// Lucian UX/UI Prompt #062 & #244 · MIT License (c) 2026 Seokwoooo
// https://lucianlabs.dev/uxui-prompt/#062 · https://lucianlabs.dev/uxui-prompt/#244

import { Platform, type TextStyle, type ViewStyle } from "react-native";
import { Easing } from "react-native-reanimated";

/**
 * Light-first Lucian UX/UI design tokens from #062 & #244.
 */
export const LUCIAN_LIGHT = {
  page: "#F4F2EE",
  surface: "#FFFFFF",
  surface2: "#F5F3EF",
  surface3: "#EAE7E1",
  ink: "#16151B",
  ink2: "#57535F",
  ink3: "#8E8A97",
  line: "rgba(22, 21, 27, 0.09)",
  line2: "rgba(22, 21, 27, 0.17)",
  accent: "#6A57F2",
  accent2: "#2F8FE0",
  accentSoft: "rgba(106, 87, 242, 0.12)",
  accentInk: "#FFFFFF",
  mint: "#119C72",
  emerald: "#10B981",
  emeraldBorder: "rgba(16, 185, 129, 0.6)",
  emeraldDone: "#059669",
  warn: "#D6731E",
  danger: "#D93A55",
  dangerTint: "rgba(217, 58, 85, 0.06)",
  rose: "#E11D48",
  roseInk: "#BE123C",
  roseBg: "rgba(225, 29, 72, 0.10)",
  roseBorder: "rgba(225, 29, 72, 0.30)",
  gradStart: "#7B61FF",
  gradMid: "#3D8BFF",
  gradEnd: "#1FB89A",
  avatarStart: "#FFE2C2",
  avatarMid: "#F2A27A",
  avatarEnd: "#B5577A",
} as const;

export const UX_EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
export const UX_SPRING = Easing.bezier(0.34, 1.45, 0.64, 1);
export const U062_SHAKE_EASE = Easing.bezier(0.36, 0.07, 0.19, 0.97);
export const U244_POP_EASE = Easing.bezier(0.3, 1.7, 0.5, 1);
export const U244_REVEAL_EASE = Easing.bezier(0.3, 1, 0.4, 1);

export const WEB_NO_OUTLINE: TextStyle =
  Platform.OS === "web"
    ? ({ outlineStyle: "none", outlineWidth: 0 } as unknown as TextStyle)
    : {};

export const LUCIAN_CARD_SHADOW: ViewStyle = Platform.select({
  web: {
    boxShadow:
      "0 0 0 1px rgba(22, 21, 27, 0.09), 0 30px 60px -36px rgba(40, 30, 80, 0.30)",
  } as ViewStyle,
  ios: {
    shadowColor: "#281E50",
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.16,
    shadowRadius: 34,
  },
  default: {
    elevation: 8,
  },
});

export const LUCIAN_LOGO_SHADOW: ViewStyle = Platform.select({
  web: {
    boxShadow: "0 10px 20px -10px rgba(91, 72, 255, 0.60)",
  } as ViewStyle,
  ios: {
    shadowColor: "#5B48FF",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
  },
  default: {
    elevation: 6,
  },
});

export const LUCIAN_FOCUS_HALO: ViewStyle = Platform.select({
  web: {
    boxShadow: "0 0 0 4px rgba(106, 87, 242, 0.12)",
  } as ViewStyle,
  ios: {
    shadowColor: "#6A57F2",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  default: {},
});
