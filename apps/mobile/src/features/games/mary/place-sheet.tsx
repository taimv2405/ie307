import type { MaryHaunting, MaryPlaceId } from "@ie307/contracts";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, View } from "react-native";

import { NightTheme } from "@/components/mary/night-theme";
import { Text } from "@/components/ui/text";

import { NightButton } from "./night-button";
import { PLACE_PICTURES } from "./place-pictures";
import { PlaceWord } from "./place-word";

type PlaceSheetProps = {
  placeId: MaryPlaceId;
  haunting: MaryHaunting;
  isNamed: boolean;
  onClose: () => void;
};

export function PlaceSheet({
  placeId,
  haunting,
  isNamed,
  onClose,
}: PlaceSheetProps) {
  const { t } = useTranslation();
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <NightTheme
        haunting={haunting}
        className="flex-1 items-center justify-center bg-black/70 p-6"
      >
        <Pressable
          aria-label={t("games.close")}
          onPress={onClose}
          className="absolute inset-0"
        />
        <View
          testID="mary-place-sheet"
          className="w-full max-w-[340px] items-center gap-4 rounded-3xl border border-outline bg-card p-6"
        >
          <Image
            source={PLACE_PICTURES[placeId]}
            style={{ width: 112, height: 112 }}
            contentFit="contain"
            accessible={false}
          />
          {isNamed ? (
            <View className="self-stretch">
              <PlaceWord placeId={placeId} />
            </View>
          ) : (
            <Text className="text-center leading-6 text-muted-foreground">
              {t(`mary.map.unknownHint.${haunting}`)}
            </Text>
          )}
          <NightButton
            testID="mary-place-close"
            variant="secondary"
            className="self-stretch"
            label={t("games.close")}
            onPress={onClose}
          />
        </View>
      </NightTheme>
    </Modal>
  );
}
