import TextRecognition, {
  TextRecognitionScript,
} from "@react-native-ml-kit/text-recognition";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Linking, Platform } from "react-native";

import { showErrorToast } from "@/components/toast";
import { useLearningLanguage } from "@/lib/learning/learning-language";
import { logger } from "@/lib/logger";

type UseOcrImportOptions = {
  onTextExtracted: (extractedText: string) => void;
};

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  quality: 0.9,
};

export function useOcrImport({ onTextExtracted }: UseOcrImportOptions) {
  const { t } = useTranslation();
  const language = useLearningLanguage();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  function promptOpenSettings(title: string) {
    Alert.alert(title, t("readings.import.permissionBody"), [
      { text: t("readings.import.cancel"), style: "cancel" },
      {
        text: t("readings.import.openSettings"),
        onPress: () => void Linking.openSettings(),
      },
    ]);
  }

  async function runOcrOnImage(uri: string) {
    setImageUri(uri);

    if (Platform.OS === "web") {
      showErrorToast(t("readings.import.ocrUnsupported"));
      return;
    }

    setIsScanning(true);
    try {
      const script =
        language === "ja"
          ? TextRecognitionScript.JAPANESE
          : TextRecognitionScript.LATIN;
      const result = await TextRecognition.recognize(uri, script);
      const recognized = result.text.trim();

      if (!recognized) {
        showErrorToast(t("readings.import.ocrNoText"));
        return;
      }

      onTextExtracted(recognized);
    } catch (error) {
      logger.error("reading import: OCR failed", error);
      showErrorToast(t("readings.import.ocrError"));
    } finally {
      setIsScanning(false);
    }
  }

  async function scanFromCamera() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      promptOpenSettings(t("readings.import.permissionCameraTitle"));
      return;
    }

    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets[0]) {
      return;
    }

    await runOcrOnImage(result.assets[0].uri);
  }

  async function scanFromGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      promptOpenSettings(t("readings.import.permissionGalleryTitle"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (result.canceled || !result.assets[0]) {
      return;
    }

    await runOcrOnImage(result.assets[0].uri);
  }

  async function pasteFromClipboard() {
    try {
      const copied = (await Clipboard.getStringAsync()).trim();
      if (!copied) {
        showErrorToast(t("readings.import.clipboardEmpty"));
        return;
      }
      onTextExtracted(copied);
    } catch (error) {
      logger.error("reading import: clipboard paste failed", error);
    }
  }

  return {
    imageUri,
    isScanning,
    clearImage: () => setImageUri(null),
    scanFromCamera,
    scanFromGallery,
    pasteFromClipboard,
  };
}
