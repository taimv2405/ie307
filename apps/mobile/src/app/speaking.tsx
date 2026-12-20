import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

import { SpeakingScreen } from "@/features/speaking/speaking-screen";

export default function SpeakingRoute() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen options={{ title: t("speaking.title") }} />
      <SpeakingScreen />
    </>
  );
}
