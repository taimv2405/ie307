import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

export const DAILY_GOALS = [5, 10, 20] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

export const LEARNING_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type LearningLevel = (typeof LEARNING_LEVELS)[number];

export const TTS_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type TtsSpeed = (typeof TTS_SPEEDS)[number];

export const APP_THEMES = ["ocean"] as const;
export type AppThemeId = (typeof APP_THEMES)[number];

const learningPreferencesSchema = z.object({
  dailyGoal: z.union([z.literal(5), z.literal(10), z.literal(20)]),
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
  version: 2,
  schema: learningPreferencesSchema,
  initialState: INITIAL_PREFERENCES,
  migrate: (persisted) => {
    const parsed = learningPreferencesSchema.safeParse(persisted);
    return parsed.success ? parsed.data : INITIAL_PREFERENCES;
  },
  actions: (set, get) => ({
    setDailyGoal(dailyGoal: DailyGoal) {
      set({ dailyGoal });
    },
    setLevel(level: LearningLevel) {
      set({ level });
    },
    setReminderEnabled(reminderEnabled: boolean) {
      set({ reminderEnabled });
    },
    stepReminderMinutes(delta: number) {
      const next = (((get().reminderMinutes + delta) % 1440) + 1440) % 1440;
      set({ reminderMinutes: next });
    },
    setReminderMinutes(reminderMinutes: number) {
      const next = ((reminderMinutes % 1440) + 1440) % 1440;
      set({ reminderMinutes: next });
    },
    setTtsSpeed(ttsSpeed: TtsSpeed) {
      set({ ttsSpeed });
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
