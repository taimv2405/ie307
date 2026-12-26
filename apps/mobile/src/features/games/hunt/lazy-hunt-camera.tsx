import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { CameraProblem } from "./camera-problem";
import type { HuntCameraProps } from "./hunt-camera";

function MissingCamera() {
  const { t } = useTranslation();
  return <CameraProblem text={t("games.hunt.updateApp")} />;
}

// Loading it throws in an app that was built before the camera was added.
const HuntCamera = lazy(() =>
  import("./hunt-camera").catch(() => ({ default: MissingCamera })),
);

export function LazyHuntCamera(props: HuntCameraProps) {
  return (
    <Suspense
      fallback={
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fff" />
        </View>
      }
    >
      <HuntCamera {...props} />
    </Suspense>
  );
}
