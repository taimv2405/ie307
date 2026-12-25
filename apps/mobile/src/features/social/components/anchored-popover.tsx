// Lucian UX/UI Prompt #077 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#077

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

/** Where the pressed element is in the window. */
export type Anchor = { x: number; y: number; width: number; height: number };

const GAP = 8;

const grow = {
  from: { opacity: 0, transform: [{ scale: 0.5 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const appear = { from: { opacity: 0 }, to: { opacity: 1 } };

type AnchoredPopoverProps = {
  anchor: Anchor;
  /** Which edge of the anchor the popover lines up with. */
  align: "start" | "end";
  width: number;
  /** Used to decide whether it fits below the anchor. */
  height: number;
  onClose: () => void;
  children: ReactNode;
};

export function AnchoredPopover({
  anchor,
  align,
  width,
  height,
  onClose,
  children,
}: AnchoredPopoverProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const minTop = insets.top + GAP;
  const maxTop = screen.height - insets.bottom - GAP - height;
  const below = anchor.y + anchor.height + GAP;
  const above = anchor.y - GAP - height;
  const opensUp = below > maxTop && above >= minTop;
  const top = opensUp ? above : Math.max(minTop, Math.min(below, maxTop));

  const wantedLeft =
    align === "end" ? anchor.x + anchor.width - width : anchor.x;
  const left = Math.max(GAP, Math.min(wantedLeft, screen.width - GAP - width));

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        style={{
          flex: 1,
          animationName: appear,
          animationDuration: ms(160),
          animationFillMode: "both",
        }}
      >
        <Pressable
          aria-label={t("social.place.close")}
          testID="popover-backdrop"
          onPress={onClose}
          className="flex-1 bg-black/35"
        />
      </Animated.View>
      <Animated.View
        style={{
          position: "absolute",
          top,
          left,
          width,
          transformOrigin: `${align === "end" ? "right" : "left"} ${opensUp ? "bottom" : "top"}`,
          animationName: grow,
          animationDuration: ms(340),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <View className="gap-2">{children}</View>
      </Animated.View>
    </Modal>
  );
}
