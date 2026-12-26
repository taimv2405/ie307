import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type SaveBarProps = {
  /** "Save" when left out. */
  saveLabel?: string;
  isReady: boolean;
  isSaved: boolean;
  canUnsave: boolean;
  onSave: () => void;
  onUnsave: () => void;
};

export function SaveBar({
  saveLabel,
  isReady,
  isSaved,
  canUnsave,
  onSave,
  onUnsave,
}: SaveBarProps) {
  const { t } = useTranslation();

  if (!isSaved) {
    return (
      <Button testID="lookup-save" disabled={!isReady} onPress={onSave}>
        <Text>{saveLabel ?? t("readings.lookup.save")}</Text>
      </Button>
    );
  }
  return (
    <View className="flex-row gap-3">
      <View
        aria-live="polite"
        className="min-h-13 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-success-container px-4"
      >
        <Icon as={Check} size={20} strokeWidth={3} className="text-success" />
        <Text className="font-bold text-success">
          {t("readings.lookup.saved")}
        </Text>
      </View>
      {canUnsave && (
        <Button variant="ghost" testID="lookup-unsave" onPress={onUnsave}>
          <Text>{t("readings.lookup.unsave")}</Text>
        </Button>
      )}
    </View>
  );
}
