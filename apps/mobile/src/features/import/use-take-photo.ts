import * as ImagePicker from "expo-image-picker";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Linking } from "react-native";

import { showErrorToast } from "@/components/toast";
import { logger } from "@/lib/logger";

import { savePhoto } from "./photo-storage";

type OnPhotoTaken = (uri: string) => void;

function firstAssetUri(result: ImagePicker.ImagePickerSuccessResult) {
  const uri = result.assets[0]?.uri;
  if (!uri) throw new Error("Camera returned no photo");
  return uri;
}

export function useTakePhoto(onTaken: OnPhotoTaken) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  function openSettings() {
    Linking.openSettings().catch((error: unknown) => {
      logger.error("Failed to open settings", error);
      showErrorToast(t("import.permission.openSettingsFailed"));
    });
  }

  async function ensurePermission() {
    let permission = await ImagePicker.getCameraPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await ImagePicker.requestCameraPermissionsAsync();
    }
    if (permission.granted) return true;

    if (permission.canAskAgain) {
      showErrorToast(t("import.permission.denied"));
    } else {
      Alert.alert(
        t("import.permission.blockedTitle"),
        t("import.permission.blockedBody"),
        [
          { text: t("import.permission.notNow"), style: "cancel" },
          { text: t("import.permission.openSettings"), onPress: openSettings },
        ],
      );
    }
    return false;
  }

  async function takePhoto() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!(await ensurePermission())) return;
      const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
      if (result.canceled) return;
      onTaken(await savePhoto(firstAssetUri(result)));
    } catch (error) {
      logger.error("Failed to take photo", error);
      showErrorToast(t("import.captureFailed"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return { busy, takePhoto };
}

async function recoverPendingPhoto() {
  const pending = await ImagePicker.getPendingResultAsync();
  if (!pending) return null;
  if ("code" in pending) throw new Error(pending.message);
  if (pending.canceled) return null;
  return savePhoto(firstAssetUri(pending));
}

export function useRecoverPendingPhoto(onTaken: OnPhotoTaken) {
  const { t } = useTranslation();

  const onRecovered = useEffectEvent((uri: string | null) => {
    if (uri) onTaken(uri);
  });
  const onFailed = useEffectEvent((error: unknown) => {
    logger.error("Failed to recover photo", error);
    showErrorToast(t("import.captureFailed"));
  });

  useEffect(() => {
    recoverPendingPhoto().then(onRecovered, onFailed);
  }, []);
}
