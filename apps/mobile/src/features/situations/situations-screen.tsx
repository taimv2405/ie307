import { router } from "expo-router";
import { ChevronRight, Mic } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Icon } from "@/components/ui/icon";
import { Text, TextClassContext } from "@/components/ui/text";

export function SituationsScreen() {
  const { t } = useTranslation();

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView contentContainerClassName="w-full max-w-xl gap-5 self-center p-6">
        <Pressable
          role="button"
          aria-label={`Speak & Mirror, ${t("situations.speakingDescription")}`}
          className="flex-row items-center gap-4 rounded-3xl border-2 border-outline bg-card px-5 py-4 active:opacity-80"
          onPress={() => router.push("/speaking")}
        >
          <TextClassContext.Provider value="text-card-foreground">
            <View className="h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-primary-container">
              <Icon
                as={Mic}
                size={22}
                className="text-primary-container-foreground"
              />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-xl font-extrabold">Speak &amp; Mirror</Text>
              <Text className="text-sm text-muted-foreground">
                {t("situations.speakingDescription")}
              </Text>
            </View>
            <Icon as={ChevronRight} size={22} />
          </TextClassContext.Provider>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}
