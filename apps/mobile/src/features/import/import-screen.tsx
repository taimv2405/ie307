import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Camera } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { useTakePhoto } from "./use-take-photo";

export function ImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { uri } = useLocalSearchParams<{ uri?: string }>();
  const { busy, takePhoto } = useTakePhoto((next) =>
    router.setParams({ uri: next }),
  );

  return (
    <ScreenContainer>
      <Stack.Screen options={{ title: t("import.photo.title") }} />
      <View className="w-full max-w-xl flex-1 gap-4 self-center p-4">
        <View className="flex-1 overflow-hidden rounded-2xl bg-muted">
          {uri ? (
            <Image
              source={{ uri }}
              style={{ flex: 1 }}
              contentFit="contain"
              accessible
              accessibilityLabel={t("import.photo.label")}
            />
          ) : null}
        </View>
        <Button size="lg" onPress={takePhoto} disabled={busy}>
          <Icon as={Camera} size={20} />
          <Text>
            {busy ? t("import.openingCamera") : t("import.photo.retake")}
          </Text>
        </Button>
      </View>
    </ScreenContainer>
  );
}
