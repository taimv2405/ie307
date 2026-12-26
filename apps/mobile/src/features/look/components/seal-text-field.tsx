import { MAX_SEAL_TEXT, sealTextSchema } from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, TextInput, View } from "react-native";

import { Text } from "@/components/ui/text";
import { suggestSigns } from "@/lib/name-card/name-signs";
import { cn } from "@/lib/utils";

const MAX_SUGGESTIONS = 6;

type SealTextFieldProps = {
  name: string;
  kana: string;
  text: string;
  onChange: (text: string) => void;
};

/** Kanji that fit the learner's name to pick from, or their own. */
export function SealTextField({
  name,
  kana,
  text,
  onChange,
}: SealTextFieldProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(text);
  const signs = suggestSigns(name);
  const suggestions = [
    ...new Set([
      ...signs,
      // Family name and given name together, the way many seals read.
      ...(signs.length > 1 ? [`${signs.at(-1)}${signs[0]}`] : []),
      ...kana.split(/[・ ]/).flatMap((word) => word[0] ?? []),
    ]),
  ].slice(0, MAX_SUGGESTIONS);

  function edit(value: string) {
    const next = value.trim();
    setDraft(next);
    if (sealTextSchema.safeParse(next).success) onChange(next);
  }

  return (
    <View className="flex-row flex-wrap items-center gap-2">
      {suggestions.map((sign) => (
        <Pressable
          key={sign}
          role="button"
          aria-pressed={sign === text}
          testID={`card-seal-text-${sign}`}
          onPress={() => edit(sign)}
          className={cn(
            "h-11 min-w-11 items-center justify-center rounded-2xl px-3 active:opacity-75",
            sign === text ? "bg-primary" : "bg-muted",
            Platform.select({
              web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
            }),
          )}
        >
          <Text
            className={cn(
              "text-lg font-bold",
              sign === text && "text-primary-foreground",
            )}
          >
            {sign}
          </Text>
        </Pressable>
      ))}
      <TextInput
        testID="card-seal-text"
        value={draft}
        onChangeText={edit}
        onBlur={() => setDraft(text)}
        aria-label={t("nameCard.edit.sealText")}
        placeholder={t("nameCard.edit.sealText")}
        placeholderTextColor="#8E8A97"
        // Room for the letters of a sign that is still being typed.
        maxLength={MAX_SEAL_TEXT * 4}
        autoCorrect={false}
        className="h-11 w-24 rounded-2xl bg-muted px-3 text-center text-lg font-bold text-foreground web:outline-none web:focus-visible:ring-[3px] web:focus-visible:ring-ring/60"
      />
    </View>
  );
}
