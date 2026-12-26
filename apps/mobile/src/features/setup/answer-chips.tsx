// Lucian UX/UI Prompt #063 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#063

import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const foldUp = {
  from: { opacity: 0, transform: [{ translateY: 60 }, { scale: 0.8 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

export type Answer = { step: number; text: string };

type AnswerChipsProps = {
  answers: readonly Answer[];
  onOpen: (step: number) => void;
};

/** What was answered so far; each one goes back to its question. */
export function AnswerChips({ answers, onOpen }: AnswerChipsProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();

  return (
    <View
      role="group"
      aria-label={t("setup.answers")}
      className="flex-row flex-wrap gap-1.5"
    >
      {answers.map(({ step, text }) => (
        <Animated.View
          key={step}
          style={{
            maxWidth: "100%",
            animationName: foldUp,
            animationDuration: ms(550),
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "both",
          }}
        >
          <Pressable
            role="button"
            testID={`setup-answer-${step}`}
            hitSlop={4}
            onPress={() => onOpen(step)}
            className={cn(
              "h-9 flex-row items-center gap-1.5 rounded-full bg-muted pl-2 pr-3 active:opacity-75",
              Platform.select({
                web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
              }),
            )}
          >
            <View className="h-[18px] w-[18px] items-center justify-center rounded-full bg-success">
              <Icon
                as={Check}
                size={11}
                strokeWidth={3.5}
                className="text-white"
              />
            </View>
            <Text numberOfLines={1} className="shrink text-[13px] font-bold">
              {text}
            </Text>
          </Pressable>
        </Animated.View>
      ))}
    </View>
  );
}
