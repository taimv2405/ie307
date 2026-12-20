import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

import {
  deleteSavedRecording,
  getSavedRecording,
  saveRecording,
} from "./recording-storage";

type Props = {
  phraseId: string;
  recordingUri: string | null;
  disabled: boolean;
  onLoad: (uri: string) => void;
  onDelete: (uri: string) => boolean;
};

export function SavedRecordingControls({
  phraseId,
  recordingUri,
  disabled,
  onLoad,
  onDelete,
}: Props) {
  const { t } = useTranslation();
  const [initial] = useState(() => {
    try {
      return { saved: getSavedRecording(phraseId), error: false };
    } catch {
      return { saved: null, error: true };
    }
  });
  const [saved, setSaved] = useState(initial.saved);
  const [error, setError] = useState(initial.error);

  function run(action: () => void) {
    setError(false);
    try {
      action();
    } catch {
      setError(true);
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-sm text-muted-foreground">
        {t("speaking.storageHint")}
      </Text>
      {saved ? (
        <>
          <Button
            variant="outline"
            disabled={disabled}
            onPress={() =>
              run(() => {
                const uri = getSavedRecording(phraseId);
                setSaved(uri);
                if (!uri) throw new Error("Missing saved recording");
                onLoad(uri);
              })
            }
          >
            <Text>{t("speaking.loadRecording")}</Text>
          </Button>
          <Button
            variant="outline"
            disabled={disabled}
            onPress={() =>
              run(() => {
                if (!onDelete(saved)) return;
                deleteSavedRecording(phraseId);
                setSaved(null);
              })
            }
          >
            <Text>{t("speaking.deleteRecording")}</Text>
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          disabled={disabled || !recordingUri}
          onPress={() =>
            run(() => {
              if (recordingUri) setSaved(saveRecording(phraseId, recordingUri));
            })
          }
        >
          <Text>{t("speaking.saveRecording")}</Text>
        </Button>
      )}
      {error && (
        <Text className="text-destructive">{t("speaking.storageError")}</Text>
      )}
    </View>
  );
}
