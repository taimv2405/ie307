import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import {
  useLearningLanguage,
  useSetLearningLanguage,
} from "@/lib/learning/learning-language";
import {
  LEARNING_LANGUAGES,
  type LearningLanguage,
} from "@/lib/learning/types";
import { cn } from "@/lib/utils";

const GLYPHS: Record<LearningLanguage, string> = {
  en: "Aa",
  ja: "あ",
};

export function LanguageSwitch() {
  const { t } = useTranslation();
  const language = useLearningLanguage();
  const setLanguage = useSetLearningLanguage();

  return (
    <View
      role="radiogroup"
      aria-label={t("learningLanguage.title")}
      className="flex-row gap-1 rounded-2xl bg-primary-container p-1"
    >
      {LEARNING_LANGUAGES.map((option) => {
        const selected = option === language;
        return (
          <Pressable
            key={option}
            role="radio"
            aria-checked={selected}
            testID={`learning-language-${option}`}
            className={cn(
              "min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl px-2 py-2",
              selected ? "bg-card" : "active:opacity-70",
            )}
            onPress={() => setLanguage(option)}
          >
            <Text
              className={cn(
                "text-lg font-extrabold",
                selected ? "text-primary" : "text-primary-container-foreground",
              )}
            >
              {GLYPHS[option]}
            </Text>
            <Text
              className={cn(
                "shrink font-bold",
                !selected && "text-primary-container-foreground",
              )}
            >
              {t(`learningLanguage.${option}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
