import { useTranslation } from "react-i18next";

import { SegmentedControl } from "@/components/segmented-control";
import { APP_LANGUAGES, setAppLanguage, toAppLanguage } from "@/lib/i18n";

import { CONTROL_SIZE } from "./control-size";
import { SettingsRow } from "./settings-row";

const APP_LANGUAGE_OPTIONS = [
  { value: "vi", label: "VI", name: APP_LANGUAGES.vi.name },
  { value: "en", label: "EN", name: APP_LANGUAGES.en.name },
] as const;

export function AppLanguageItem() {
  const { t, i18n } = useTranslation();
  const appLanguage = toAppLanguage(i18n.resolvedLanguage);
  const title = t("settings.appLanguage.title");

  return (
    <SettingsRow title={title} value={APP_LANGUAGES[appLanguage].name}>
      <SegmentedControl
        style={CONTROL_SIZE}
        label={title}
        value={appLanguage}
        options={APP_LANGUAGE_OPTIONS}
        onValueChange={setAppLanguage}
      />
    </SettingsRow>
  );
}
