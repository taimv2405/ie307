import { useScrollToTop } from "expo-router";
import { KeyRound } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewInstance } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Text } from "@/components/ui/text";
import { APP_VERSION } from "@/lib/app-version";

import { AboutSection } from "./components/about-section";
import { AccountCard } from "./components/account-card";
import { AppThemeRow } from "./components/app-theme-row";
import { ChangePasswordDialog } from "./components/change-password-dialog";
import { DeleteAccountButton } from "./components/delete-account-button";
import { NotificationRow } from "./components/notification-row";
import { PrivacySection } from "./components/privacy-section";
import { SettingsLink } from "./components/settings-link";
import { SettingsSection } from "./components/settings-section";
import { SignOutButton } from "./components/sign-out-button";
import { SwitchAccountButton } from "./components/switch-account-button";

export function SettingsScreen() {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [changingPassword, setChangingPassword] = useState(false);
  useScrollToTop(scrollRef);

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-12 pt-4"
      >
        <Text role="heading" className="text-3xl font-extrabold">
          {t("settings.title")}
        </Text>

        <AccountCard />

        <SettingsSection title={t("settings.preferences")}>
          <NotificationRow />
          <AppThemeRow />
          <SettingsLink
            testID="open-reset-password"
            icon={KeyRound}
            title={t("settings.password.title")}
            hint={t("settings.password.subtitle")}
            onPress={() => setChangingPassword(true)}
          />
        </SettingsSection>
        <PrivacySection />
        <AboutSection />

        <Text className="text-center text-xs font-semibold text-muted-foreground">
          {t("settings.about.version", { version: APP_VERSION })}
        </Text>
        <SwitchAccountButton />
        <SignOutButton />
        <DeleteAccountButton />
      </ScrollView>

      {changingPassword && (
        <ChangePasswordDialog onClose={() => setChangingPassword(false)} />
      )}
    </ScreenContainer>
  );
}
