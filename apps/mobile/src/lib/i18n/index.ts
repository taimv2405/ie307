import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { keys, mapValues } from "remeda";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

import enTranslations from "./locales/en/translation.json";
import viTranslations from "./locales/vi/translation.json";

export const APP_LANGUAGES = {
  en: { name: "English", translation: enTranslations },
  vi: {
    name: "Tiếng Việt",
    translation: viTranslations satisfies typeof enTranslations,
  },
} as const;

export type AppLanguage = keyof typeof APP_LANGUAGES;

const APP_LANGUAGE_CODES = keys(APP_LANGUAGES);

const FALLBACK_APP_LANGUAGE: AppLanguage = "en";

const appLanguageSchema = z.enum(APP_LANGUAGE_CODES);

const useAppLanguageStore = createPersistedStore({
  name: "appLanguage",
  version: 1,
  schema: z.object({ language: appLanguageSchema.nullable() }),
  initialState: { language: null as AppLanguage | null },
  actions: (set) => ({
    choose(language: AppLanguage) {
      set({ language });
      void i18n.changeLanguage(language);
    },
  }),
});

export function toAppLanguage(value: unknown): AppLanguage {
  const parsed = appLanguageSchema.safeParse(value);
  return parsed.success ? parsed.data : FALLBACK_APP_LANGUAGE;
}

function detectDeviceAppLanguage(): AppLanguage {
  for (const { languageCode } of getLocales()) {
    const parsed = appLanguageSchema.safeParse(languageCode);
    if (parsed.success) {
      return parsed.data;
    }
  }
  return FALLBACK_APP_LANGUAGE;
}

export function setAppLanguage(language: AppLanguage) {
  useAppLanguageStore.getState().actions.choose(language);
}

i18n.use(initReactI18next).init({
  resources: mapValues(APP_LANGUAGES, ({ translation }) => ({ translation })),
  lng: useAppLanguageStore.getState().language ?? detectDeviceAppLanguage(),
  fallbackLng: FALLBACK_APP_LANGUAGE,
  supportedLngs: APP_LANGUAGE_CODES,
  interpolation: { escapeValue: false },
  react: { transSupportBasicHtmlNodes: false },
});

export default i18n;
