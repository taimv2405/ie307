// Lucian UX/UI Prompt #362 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#362
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import {
  WHEEL_HEIGHT,
  WHEEL_ROW_HEIGHT,
  WheelPicker,
} from "@/components/wheel-picker";
import {
  useLearningPreferences,
  useLearningPreferencesActions,
} from "@/lib/learning/preferences";
import { cn } from "@/lib/utils";

type ReminderTimePickerProps = {
  disabled: boolean;
};

/** Hour and minute drums for the reminder time, on a 24-hour clock. */
export function ReminderTimePicker({ disabled }: ReminderTimePickerProps) {
  const { t } = useTranslation();
  const { reminderMinutes } = useLearningPreferences();
  const { setReminderHour, setReminderMinute } =
    useLearningPreferencesActions();

  return (
    <View
      role="group"
      aria-label={t("settings.learning.reminderTimeLabel")}
      testID="reminder-time"
      className={cn(
        "mb-5 flex-row justify-center gap-1",
        disabled && "opacity-50",
      )}
      style={{ height: WHEEL_HEIGHT }}
    >
      {/* Whatever sits on this line is the chosen time. */}
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 rounded-xl border border-outline bg-muted"
        style={{
          top: (WHEEL_HEIGHT - WHEEL_ROW_HEIGHT) / 2,
          height: WHEEL_ROW_HEIGHT,
        }}
      />
      <WheelPicker
        count={24}
        value={Math.floor(reminderMinutes / 60)}
        onChange={setReminderHour}
        label={t("settings.learning.reminderHour")}
        disabled={disabled}
        testID="reminder-hour"
      />
      <WheelPicker
        count={60}
        value={reminderMinutes % 60}
        onChange={setReminderMinute}
        label={t("settings.learning.reminderMinute")}
        disabled={disabled}
        testID="reminder-minute"
      />
    </View>
  );
}
