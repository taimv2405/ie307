import { kanaNameSchema, MAX_KANA_NAME } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { toKatakanaName } from "@/lib/name-card/to-katakana";

type KanaNameFieldProps = {
  /** Null while the app writes the name for the learner. */
  kana: string | null;
  suggestion: string;
  onChange: (kana: string | null) => void;
};

/** Takes kana as they are and turns latin letters into katakana. */
function readKana(text: string): string | null {
  const trimmed = text.trim();
  if (kanaNameSchema.safeParse(trimmed).success) return trimmed;
  const converted = toKatakanaName(trimmed);
  return kanaNameSchema.safeParse(converted).success ? converted : null;
}

export function KanaNameField({
  kana,
  suggestion,
  onChange,
}: KanaNameFieldProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(kana ?? suggestion);

  function edit(text: string) {
    setDraft(text);
    onChange(readKana(text));
  }

  return (
    <View className="flex-row items-center gap-2">
      <TextInput
        testID="card-kana"
        value={draft}
        onChangeText={edit}
        // Latin letters stay as typed until then, so typing is not disturbed.
        onBlur={() => setDraft(readKana(draft) ?? suggestion)}
        aria-label={t("nameCard.edit.name")}
        placeholder={suggestion || "ミン・アイン"}
        placeholderTextColor="#8E8A97"
        maxLength={MAX_KANA_NAME * 2}
        autoCorrect={false}
        className="h-12 min-w-0 flex-1 rounded-2xl bg-muted px-4 text-base font-bold text-foreground web:outline-none web:focus-visible:ring-[3px] web:focus-visible:ring-ring/60"
      />
      {kana !== null && kana !== suggestion && suggestion.length > 0 && (
        <Button
          testID="card-kana-reset"
          variant="secondary"
          className="h-12 sm:h-12"
          onPress={() => {
            setDraft(suggestion);
            onChange(null);
          }}
        >
          <Text>{t("nameCard.edit.suggest")}</Text>
        </Button>
      )}
    </View>
  );
}
