import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";

import { useSetColorSchemePreference } from "@/lib/theme/color-scheme";

import { SettingsRow } from "./settings-row";
import { SkySwitch } from "./sky-switch";

export function ColorSchemeItem() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const setPreference = useSetColorSchemePreference();
  const shown = colorScheme === "dark" ? "dark" : "light";

  return (
    <SettingsRow
      title={t("settings.colorScheme.title")}
      value={t(`settings.colorScheme.${shown}`)}
    >
      <SkySwitch
        night={shown === "dark"}
        label={t("settings.colorScheme.darkMode")}
        onPress={() => setPreference(shown === "dark" ? "light" : "dark")}
      />
    </SettingsRow>
  );
}
