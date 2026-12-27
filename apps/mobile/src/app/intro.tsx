import { router } from "expo-router";

import { AppIntroScreen } from "@/features/intro/intro-screen";

export default function IntroRoute() {
  return (
    <AppIntroScreen
      mode="replay"
      onFinish={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/");
        }
      }}
    />
  );
}
