import { AppIntroScreen } from "@/features/intro/intro-screen";
import { SetupScreen } from "@/features/setup/setup-screen";
import { useIntroStore, useHasSeenIntro } from "@/lib/intro/intro-store";

export default function SetupRoute() {
  const hasSeenIntro = useHasSeenIntro();
  const markSeen = useIntroStore((state) => state.actions.markSeen);

  if (!hasSeenIntro) {
    return <AppIntroScreen mode="onboarding" onFinish={markSeen} />;
  }

  return <SetupScreen />;
}
