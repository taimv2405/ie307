import { JLPT_LEVELS, type JlptLevel } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type LevelPickerProps = {
  value: JlptLevel;
  onValueChange: (level: JlptLevel) => void;
  /** Starts the test id of each level, as in "exam-level-N5". */
  testIDPrefix: string;
};

/** Shows every JLPT level at once; the picked one looks like a raised key. */
export function LevelPicker({
  value,
  onValueChange,
  testIDPrefix,
}: LevelPickerProps) {
  const { t } = useTranslation();
  return (
    <View
      role="radiogroup"
      aria-label={t("exam.levelPickerLabel")}
      className="flex-row gap-1 rounded-2xl bg-muted p-1"
    >
      {JLPT_LEVELS.map((level) => {
        const active = level === value;
        return (
          <Pressable
            key={level}
            role="radio"
            aria-checked={active}
            testID={`${testIDPrefix}-${level}`}
            onPress={() => onValueChange(level)}
            className={cn(
              "min-h-12 flex-1 items-center justify-center rounded-xl border-b-4 active:opacity-75",
              active ? "border-primary-edge bg-primary" : "border-transparent",
            )}
          >
            <Text
              maxFontSizeMultiplier={1.4}
              className={cn(
                "font-extrabold",
                active
                  ? "text-primary-foreground"
                  : "text-primary-container-foreground",
              )}
            >
              {level}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
