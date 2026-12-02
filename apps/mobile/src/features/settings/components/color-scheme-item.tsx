import { useTranslation } from "react-i18next";
import { fromKeys } from "remeda";

import { SimpleSelect } from "@/components/simple-select";
import {
  APP_COLOR_SCHEMES,
  useColorSchemePreference,
  useSetColorSchemePreference,
} from "@/lib/theme/color-scheme";

import { SettingsItem } from "./settings-item";

export function ColorSchemeItem() {
  const { t } = useTranslation();
  const colorSchemePreference = useColorSchemePreference();
  const setColorSchemePreference = useSetColorSchemePreference();
  const title = t("settings.colorScheme.title");

  return (
    <SettingsItem title={title}>
      <SimpleSelect
        label={title}
        value={colorSchemePreference}
        options={fromKeys(APP_COLOR_SCHEMES, (scheme) => ({
          label: t(`settings.colorScheme.${scheme}`),
        }))}
        onValueChange={setColorSchemePreference}
      />
    </SettingsItem>
  );
}
