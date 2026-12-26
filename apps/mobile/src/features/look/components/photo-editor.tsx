import { ImageUp, Link2, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, ScrollView, TextInput, View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { logger } from "@/lib/logger";
import { pickPhoto } from "@/lib/look/pick-photo";

type PhotoEditorProps = {
  avatarUrl: string | null;
  onChange: (avatarUrl: string | null) => void;
};

export function PhotoEditor({ avatarUrl, onChange }: PhotoEditorProps) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const [link, setLink] = useState("");
  const [isLinkBad, setIsLinkBad] = useState(false);

  async function pick() {
    setPicking(true);
    try {
      const photo = await pickPhoto();
      if (photo) onChange(photo);
    } catch (error) {
      logger.error("Could not pick a photo", error);
      showErrorToast(t("look.photo.failed"));
    } finally {
      setPicking(false);
    }
  }

  function applyLink() {
    const trimmed = link.trim();
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setIsLinkBad(true);
      return;
    }
    onChange(trimmed);
    setLink("");
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-4 px-4 pb-8 pt-1"
    >
      <Button
        testID="look-photo-pick"
        disabled={picking}
        onPress={() => void pick()}
      >
        {picking ? (
          <ActivityIndicator size="small" />
        ) : (
          <Icon as={ImageUp} size={18} className="text-primary-foreground" />
        )}
        <Text>{t("look.photo.pick")}</Text>
      </Button>

      <View className="gap-1.5">
        <View className="flex-row gap-2">
          <View className="h-12 min-w-0 flex-1 flex-row items-center gap-2 rounded-2xl bg-muted px-3.5">
            <Icon as={Link2} size={16} className="text-muted-foreground" />
            <TextInput
              testID="look-photo-link"
              value={link}
              onChangeText={(value) => {
                setLink(value);
                setIsLinkBad(false);
              }}
              onSubmitEditing={applyLink}
              aria-label={t("look.photo.link")}
              placeholder={t("look.photo.link")}
              placeholderTextColor="#8E8A97"
              autoCapitalize="none"
              autoCorrect={false}
              inputMode="url"
              className="h-full min-w-0 flex-1 text-sm font-semibold text-foreground web:outline-none"
            />
          </View>
          <Button
            variant="secondary"
            className="h-12 sm:h-12"
            disabled={link.trim().length === 0}
            onPress={applyLink}
          >
            <Text>{t("look.photo.useLink")}</Text>
          </Button>
        </View>
        {isLinkBad && (
          <Text role="alert" className="text-xs font-bold text-destructive">
            {t("settings.profile.invalidUrl")}
          </Text>
        )}
      </View>

      {avatarUrl && (
        <Button
          testID="look-photo-remove"
          variant="outline"
          onPress={() => onChange(null)}
        >
          <Icon as={Trash2} size={17} className="text-destructive" />
          <Text className="text-destructive">{t("look.photo.remove")}</Text>
        </Button>
      )}
    </ScrollView>
  );
}
