import { ArrowRight } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import { ActivityIcon } from "@/components/activity-icon";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useActivities, useCreateActivity } from "@/lib/activities";
import { findActivity } from "@/lib/activities/find-activity";
import {
  ACTIVITY_IDS,
  type ActivityPhrase,
  type AnyActivityId,
} from "@/lib/activities/types";
import { ApiError } from "@/lib/api";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

const MIN_LENGTH = 2;
const MAX_LENGTH = 120;
/** Older ones would push the ready-made activities out of sight. */
const RECENT_COUNT = 3;

type ActivityPickerProps = {
  /** The phrases come along when they were only just written. */
  onPick: (activityId: AnyActivityId, phrases?: ActivityPhrase[]) => void;
};

function getErrorKey(error: Error) {
  const status = error instanceof ApiError ? error.status : null;
  if (status === 422) return "today.create.notActivity";
  if (status === 429) return "today.create.tooMany";
  return "today.create.failed";
}

export function ActivityPicker({ onPick }: ActivityPickerProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const { customIds, getTitle } = useActivities();
  const { mutate, reset, isPending, error } = useCreateActivity();
  const canSubmit = text.trim().length >= MIN_LENGTH;

  function handleSubmit() {
    if (!canSubmit || isPending) {
      return;
    }
    const activityId = findActivity(text);
    if (activityId) {
      setText("");
      onPick(activityId);
      return;
    }
    mutate(text.trim(), {
      onSuccess: ({ activity, phrases }) => {
        setText("");
        onPick(activity.id, phrases);
      },
    });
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
            reset();
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleSubmit}
          editable={!isPending}
          maxLength={MAX_LENGTH}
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
            aria-busy={isPending}
            disabled={isPending}
            testID="today-submit"
            className="h-12 w-12 items-center justify-center active:opacity-70"
            onPress={handleSubmit}
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              {isPending ? (
                <ActivityIndicator
                  color={THEME[colorScheme ?? "light"].primaryForeground}
                />
              ) : (
                <Icon
                  as={ArrowRight}
                  size={22}
                  className="text-primary-foreground"
                />
              )}
            </View>
          </Pressable>
        )}
      </View>
      {(isPending || error) && (
        <Text
          aria-live="polite"
          testID={error ? "today-create-error" : "today-creating"}
          className="px-5 font-semibold text-primary-container-foreground"
        >
          {t(error ? getErrorKey(error) : "today.create.pending")}
        </Text>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-2 px-5"
      >
        {[...customIds.slice(0, RECENT_COUNT), ...ACTIVITY_IDS].map((id) => (
          <Pressable
            key={id}
            role="button"
            disabled={isPending}
            testID={`activity-${id}`}
            className={cn(
              "min-w-[88px] max-w-[136px] items-center gap-1.5 rounded-2xl bg-card px-2 py-3 active:opacity-70",
              isPending && "opacity-60",
            )}
            onPress={() => onPick(id)}
          >
            <ActivityIcon activityId={id} size={48} />
            <Text numberOfLines={1} className="text-sm font-bold">
              {getTitle(id)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
