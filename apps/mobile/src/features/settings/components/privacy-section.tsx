import { Ban, EyeOff, MapPinOff } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuthUser } from "@/lib/auth";
import { useBlockedLearners } from "@/lib/safety/use-blocks";

import { BlockedSheet } from "./blocked-sheet";
import { PrivacySwitch } from "./privacy-switch";
import { SettingsLink } from "./settings-link";
import { SettingsSection } from "./settings-section";

/** What others can see, and who sees nothing at all. */
export function PrivacySection() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const count = useBlockedLearners().data?.blocked.length;
  const [showsBlocked, setShowsBlocked] = useState(false);

  if (!user) return null;
  return (
    <>
      <SettingsSection title={t("settings.privacy.title")}>
        <PrivacySwitch setting="hideCity" icon={MapPinOff} user={user} />
        <PrivacySwitch setting="hideOnline" icon={EyeOff} user={user} />
        <SettingsLink
          testID="open-blocked"
          icon={Ban}
          title={t("safety.list.title")}
          hint={
            count === undefined
              ? undefined
              : count === 0
                ? t("settings.privacy.blockedNone")
                : t("settings.privacy.blockedCount", { count })
          }
          onPress={() => setShowsBlocked(true)}
        />
      </SettingsSection>
      {showsBlocked && <BlockedSheet onClose={() => setShowsBlocked(false)} />}
    </>
  );
}
