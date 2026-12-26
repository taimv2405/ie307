import { CameraView, useCameraPermissions } from "expo-camera";
import { SwitchCamera } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  View,
} from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAppColors } from "@/lib/theme/app-theme";
import { cn } from "@/lib/utils";

import { CameraProblem } from "./camera-problem";
import { preparePhoto } from "./prepare-photo";

export type HuntCameraProps = {
  /** Between two rounds, or while the last photo is being checked. */
  isPaused: boolean;
  isChecking: boolean;
  onPhoto: (uri: string) => void;
  onFailed: () => void;
};

/** Only for `LazyHuntCamera`. */
export default function HuntCamera({
  isPaused,
  isChecking,
  onPhoto,
  onFailed,
}: HuntCameraProps) {
  const colors = useAppColors();
  const { t } = useTranslation();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isReady, setIsReady] = useState(false);
  const [isTaking, setIsTaking] = useState(false);
  const [mountFailed, setMountFailed] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");

  const shouldAsk =
    permission !== null && !permission.granted && permission.canAskAgain;
  const askedRef = useRef(false);
  useEffect(() => {
    if (!shouldAsk || askedRef.current) return;
    askedRef.current = true;
    void requestPermission();
  }, [requestPermission, shouldAsk]);

  async function takePhoto() {
    setIsTaking(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.7,
        shutterSound: false,
        imageType: "jpg",
      });
      if (photo) onPhoto(await preparePhoto(photo.uri));
    } catch {
      onFailed();
    } finally {
      setIsTaking(false);
    }
  }

  if (permission === null) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color="#fff" />
      </View>
    );
  }
  if (!permission.granted || mountFailed) {
    return (
      <CameraProblem
        text={t(
          mountFailed ? "games.hunt.noCamera" : "games.hunt.cameraDenied",
        )}
      >
        {!mountFailed &&
          (permission.canAskAgain ? (
            <Button onPress={() => void requestPermission()}>
              <Text>{t("games.hunt.allowCamera")}</Text>
            </Button>
          ) : (
            Platform.OS !== "web" && (
              <Button onPress={() => void Linking.openSettings()}>
                <Text>{t("games.hunt.openSettings")}</Text>
              </Button>
            )
          ))}
      </CameraProblem>
    );
  }

  const canShoot = isReady && !isPaused && !isTaking && !isChecking;
  return (
    <View className="flex-1">
      <CameraView
        ref={cameraRef}
        style={{ flex: 1 }}
        facing={facing}
        animateShutter={false}
        onCameraReady={() => setIsReady(true)}
        onMountError={() => setMountFailed(true)}
      />
      <View className="absolute inset-x-0 bottom-5 flex-row items-center justify-center">
        <Pressable
          role="button"
          testID="hunt-shutter"
          aria-label={t("games.hunt.takePhoto")}
          disabled={!canShoot}
          onPress={() => void takePhoto()}
          className={cn(
            "h-20 w-20 items-center justify-center rounded-full border-4 border-white active:scale-95",
            !canShoot && "opacity-60",
          )}
        >
          <View className="h-[60px] w-[60px] items-center justify-center rounded-full bg-white">
            {(isTaking || isChecking) && (
              <ActivityIndicator size="large" color={colors.primary} />
            )}
          </View>
        </Pressable>
        <Pressable
          role="button"
          testID="hunt-flip"
          aria-label={t("games.hunt.flip")}
          onPress={() => setFacing(facing === "back" ? "front" : "back")}
          className="absolute right-6 h-12 w-12 items-center justify-center rounded-full bg-black/50 active:opacity-70"
        >
          <Icon as={SwitchCamera} size={22} className="text-white" />
        </Pressable>
      </View>
    </View>
  );
}
