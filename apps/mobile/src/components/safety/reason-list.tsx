// Lucian UX/UI Prompt #015 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#015

import { REPORT_REASONS, type ReportReason } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

type ReasonListProps = {
  value: ReportReason | null;
  onChange: (reason: ReportReason) => void;
};

/** One frame slides to the picked reason instead of each having its own. */
export function ReasonList({ value, onChange }: ReasonListProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [rows, setRows] = useState<
    Partial<Record<ReportReason, { y: number; height: number }>>
  >({});
  const frame = value && rows[value];

  return (
    <View
      role="radiogroup"
      aria-label={t("safety.reportSheet.reasonLabel")}
      className="gap-2"
    >
      {REPORT_REASONS.map((reason) => {
        const isPicked = reason === value;
        return (
          <Pressable
            key={reason}
            role="radio"
            testID={`reason-${reason}`}
            aria-checked={isPicked}
            onPress={() => onChange(reason)}
            onLayout={({ nativeEvent: { layout } }) =>
              setRows((previous) => ({
                ...previous,
                [reason]: { y: layout.y, height: layout.height },
              }))
            }
            className="min-h-12 flex-row items-center gap-3 rounded-2xl border border-outline px-3.5 py-2.5 active:bg-muted"
          >
            <View
              className={cn(
                "h-[22px] w-[22px] items-center justify-center rounded-full border-2",
                isPicked ? "border-primary" : "border-input",
              )}
            >
              <Animated.View
                style={{
                  transform: [{ scale: isPicked ? 1 : 0 }],
                  transitionProperty: "transform",
                  transitionDuration: ms(450),
                  transitionTimingFunction: LUCIAN_SPRING,
                }}
              >
                <View className="h-3 w-3 rounded-full bg-primary" />
              </Animated.View>
            </View>
            <Text className="flex-1 text-[15px] font-bold">
              {t(`safety.reportSheet.reasons.${reason}`)}
            </Text>
          </Pressable>
        );
      })}
      {frame && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: frame.y,
            height: frame.height,
            transitionProperty: ["top", "height"],
            transitionDuration: ms(550),
            transitionTimingFunction: LUCIAN_SPRING,
          }}
        >
          <View className="flex-1 rounded-2xl border-2 border-primary" />
        </Animated.View>
      )}
    </View>
  );
}
