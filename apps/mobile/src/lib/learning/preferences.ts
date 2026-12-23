import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

export const DAILY_GOAL_MIN = 5;
export const DAILY_GOAL_MAX = 100;
export const DAILY_GOAL_STEP = 5;

export const LEARNING_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type LearningLevel = (typeof LEARNING_LEVELS)[number];

export const TTS_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type TtsSpeed = (typeof TTS_SPEEDS)[number];

export const APP_THEMES = ["ocean"] as const;
export type AppThemeId = (typeof APP_THEMES)[number];

function clampDailyGoal(value: number): number {
  const snapped = Math.round(value / DAILY_GOAL_STEP) * DAILY_GOAL_STEP;
  return Math.min(DAILY_GOAL_MAX, Math.max(DAILY_GOAL_MIN, snapped));
}

const learningPreferencesSchema = z.object({
  dailyGoal: z
    .number()
    .int()
    .min(DAILY_GOAL_MIN)
    .max(DAILY_GOAL_MAX)
    .refine((value) => value % DAILY_GOAL_STEP === 0),
  level: z.enum(LEARNING_LEVELS),
  reminderEnabled: z.boolean(),
  reminderMinutes: z.number().int().min(0).max(1439),
  ttsSpeed: z.union([
    z.literal(0.25),
    z.literal(0.5),
    z.literal(0.75),
    z.literal(1),
    z.literal(1.25),
    z.literal(1.5),
    z.literal(1.75),
    z.literal(2),
  ]),
  appTheme: z.enum(APP_THEMES),
});

export type LearningPreferencesState = z.infer<
  typeof learningPreferencesSchema
>;

const INITIAL_PREFERENCES: LearningPreferencesState = {
  dailyGoal: 10,
  level: "A2",
  reminderEnabled: false,
  reminderMinutes: 20 * 60,
  ttsSpeed: 1,
  appTheme: "ocean",
};

export function formatReminderTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export const useLearningPreferencesStore = createPersistedStore({
  name: "learningPreferences",
  version: 3,
  schema: learningPreferencesSchema,
  initialState: INITIAL_PREFERENCES,
  migrate: (persisted) => {
    const parsed = learningPreferencesSchema.safeParse(persisted);
    return parsed.success ? parsed.data : INITIAL_PREFERENCES;
  },
  actions: (set, get) => ({
    setDailyGoal(dailyGoal: number) {
      set({ dailyGoal: clampDailyGoal(dailyGoal) });
    },
    stepDailyGoal(direction: -1 | 1) {
      set({
        dailyGoal: clampDailyGoal(
          get().dailyGoal + direction * DAILY_GOAL_STEP,
        ),
      });
    },
    setLevel(level: LearningLevel) {
      set({ level });
    },
    stepLevel(direction: -1 | 1) {
      const idx = LEARNING_LEVELS.indexOf(get().level);
      const nextIdx = Math.min(
        LEARNING_LEVELS.length - 1,
        Math.max(0, idx + direction),
      );
      const nextLevel = LEARNING_LEVELS[nextIdx];
      if (nextLevel) {
        set({ level: nextLevel });
      }
    },
    setReminderEnabled(reminderEnabled: boolean) {
      set({ reminderEnabled });
    },
    setReminderHour(hour: number) {
      const minute = get().reminderMinutes % 60;
      set({ reminderMinutes: (((hour % 24) + 24) % 24) * 60 + minute });
    },
    setReminderMinute(minute: number) {
      const hour = Math.floor(get().reminderMinutes / 60);
      set({ reminderMinutes: hour * 60 + (((minute % 60) + 60) % 60) });
    },
    setTtsSpeed(ttsSpeed: TtsSpeed) {
      set({ ttsSpeed });
    },
    stepTtsSpeed(direction: -1 | 1) {
      const idx = TTS_SPEEDS.indexOf(get().ttsSpeed);
      const nextIdx = Math.min(
        TTS_SPEEDS.length - 1,
        Math.max(0, idx + direction),
      );
      const nextSpeed = TTS_SPEEDS[nextIdx];
      if (nextSpeed !== undefined) {
        set({ ttsSpeed: nextSpeed });
      }
    },
    setAppTheme(appTheme: AppThemeId) {
      set({ appTheme });
    },
  }),
});

export function useLearningPreferences() {
  const dailyGoal = useLearningPreferencesStore((s) => s.dailyGoal);
  const level = useLearningPreferencesStore((s) => s.level);
  const reminderEnabled = useLearningPreferencesStore((s) => s.reminderEnabled);
  const reminderMinutes = useLearningPreferencesStore((s) => s.reminderMinutes);
  const ttsSpeed = useLearningPreferencesStore((s) => s.ttsSpeed);
  const appTheme = useLearningPreferencesStore((s) => s.appTheme);

  return {
    dailyGoal,
    level,
    reminderEnabled,
    reminderMinutes,
    ttsSpeed,
    appTheme,
  };
}

export function useLearningPreferencesActions() {
  return useLearningPreferencesStore((s) => s.actions);
}
