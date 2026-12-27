import { router } from "expo-router";
import {
  Compass,
  FileText,
  MessageSquareHeart,
  ShieldCheck,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { openLegal } from "@/lib/open-legal";

import { FeedbackSheet } from "./feedback-sheet";
import { SettingsLink } from "./settings-link";
import { SettingsSection } from "./settings-section";

export function AboutSection() {
  const { t } = useTranslation();
  const [givingFeedback, setGivingFeedback] = useState(false);

  return (
    <>
      <SettingsSection title={t("settings.about.title")}>
        <SettingsLink
          testID="open-app-intro"
          icon={Compass}
          title={t("settings.about.appIntro")}
          hint={t("settings.about.appIntroHint")}
          onPress={() => router.push("/intro")}
        />
        <SettingsLink
          testID="open-feedback"
          icon={MessageSquareHeart}
          title={t("settings.about.feedback")}
          hint={t("settings.about.feedbackHint")}
          onPress={() => setGivingFeedback(true)}
        />
        <SettingsLink
          testID="open-terms"
          icon={FileText}
          title={t("settings.about.terms")}
          onPress={() => openLegal("terms")}
        />
        <SettingsLink
          testID="open-privacy"
          icon={ShieldCheck}
          title={t("settings.about.privacy")}
          onPress={() => openLegal("privacy")}
        />
      </SettingsSection>
      {givingFeedback && (
        <FeedbackSheet onClose={() => setGivingFeedback(false)} />
      )}
    </>
  );
}
