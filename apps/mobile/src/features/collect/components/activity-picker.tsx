import { ArrowRight } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { findActivity } from "@/lib/activities/find-activity";
import { ACTIVITY_IDS, type ActivityId } from "@/lib/activities/types";
import { cn } from "@/lib/utils";

type ActivityPickerProps = {
  onPick: (activityId: ActivityId) => void;
};

export function ActivityPicker({ onPick }: ActivityPickerProps) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const canSubmit = text.trim() !== "";

  function handleSubmit() {
    if (!canSubmit) {
      return;
    }
    // Only the ready-made packs exist until the AI endpoint does.
    const activityId = findActivity(text);
    if (activityId) {
      setText("");
      onPick(activityId);
    } else {
      setNoMatch(true);
    }
  }

  return (
    <View className="gap-3">
      <View
        className={cn(
          "mx-5 min-h-13 flex-row items-center rounded-2xl border-2 bg-card pl-4 pr-1",
          focused ? "border-primary" : "border-transparent",
        )}
      >
        <TextInput
          value={text}
          onChangeText={(value) => {
            setText(value);
            setNoMatch(false);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleSubmit}
          aria-label={t("today.inputLabel")}
          placeholder={t("today.inputPlaceholder")}
          returnKeyType="go"
          testID="today-input"
          className="flex-1 py-3 font-sans text-base text-foreground placeholder:text-muted-foreground web:outline-none"
        />
        {canSubmit && (
          <Pressable
            role="button"
            aria-label={t("today.submit")}
            testID="today-submit"
            className="h-12 w-12 items-center justify-center active:opacity-70"
            onPress={handleSubmit}
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <Icon
                as={ArrowRight}
                size={22}
                className="text-primary-foreground"
              />
            </View>
          </Pressable>
        )}
      </View>
      {noMatch && (
        <Text
          aria-live="polite"
          testID="today-no-match"
          className="px-5 font-semibold text-primary-container-foreground"
        >
          {t("today.noMatch")}
        </Text>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-2 px-5"
      >
        {ACTIVITY_IDS.map((activityId) => (
          <Pressable
            key={activityId}
            role="button"
            testID={`activity-${activityId}`}
            className="min-w-[88px] items-center gap-1.5 rounded-2xl bg-card px-2 py-3 active:opacity-70"
            onPress={() => onPick(activityId)}
          >
            <Illustration name={activityId} size={48} />
            <Text className="text-sm font-bold">
              {t(`activities.${activityId}`)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
