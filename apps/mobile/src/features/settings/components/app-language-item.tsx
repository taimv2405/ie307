import { useTranslation } from "react-i18next";
import { mapValues } from "remeda";

import { SimpleSelect } from "@/components/simple-select";
import { APP_LANGUAGES, setAppLanguage, toAppLanguage } from "@/lib/i18n";

import { SettingsItem } from "./settings-item";

const APP_LANGUAGE_OPTIONS = mapValues(APP_LANGUAGES, ({ name }) => ({
  label: name,
}));

export function AppLanguageItem() {
  const { t, i18n } = useTranslation();
  const appLanguage = toAppLanguage(i18n.resolvedLanguage);
  const title = t("settings.appLanguage.title");

  return (
    <SettingsItem title={title}>
      <SimpleSelect
        label={title}
        value={appLanguage}
        options={APP_LANGUAGE_OPTIONS}
        onValueChange={setAppLanguage}
      />
    </SettingsItem>
  );
}
