import { JLPT_LEVELS, type JlptLevel } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type LevelStepProps = {
  value: JlptLevel | null;
  onPick: (level: JlptLevel) => void;
};

/** Says what each level means, as beginners do not know the names. */
export function LevelStep({ value, onPick }: LevelStepProps) {
  const { t } = useTranslation();

  return (
    <View role="radiogroup" className="gap-2.5">
      {JLPT_LEVELS.map((level) => {
        const isPicked = level === value;
        return (
          <Pressable
            key={level}
            role="radio"
            testID={`setup-level-${level}`}
            aria-checked={isPicked}
            onPress={() => onPick(level)}
            className={cn(
              "min-h-[64px] flex-row items-center gap-3.5 rounded-2xl border-2 bg-card px-3.5 py-2.5 active:opacity-75",
              isPicked ? "border-primary" : "border-outline",
              Platform.select({
                web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
              }),
            )}
          >
            <View
              className={cn(
                "h-11 w-11 items-center justify-center rounded-full",
                isPicked ? "bg-primary" : "bg-primary-container",
              )}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                className={cn(
                  "text-sm font-black",
                  isPicked
                    ? "text-primary-foreground"
                    : "text-primary-container-foreground",
                )}
              >
                {level}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-extrabold leading-6">
                {t(`setup.level.names.${level}`)}
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                {t(`setup.level.hints.${level}`)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
