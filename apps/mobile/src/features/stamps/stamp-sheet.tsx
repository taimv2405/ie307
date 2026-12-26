import {
  type CityId,
  type CityStamp,
  CITIES,
  COUNTRIES,
} from "@ie307/contracts";
import { Radar, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CityStamp as StampArt,
  toStampDate,
} from "@/components/stamps/city-stamp";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { useMatchFiltersActions } from "@/lib/social/match-filters";

type StampSheetProps = {
  city: CityId;
  /** Missing while the learner has not talked with anyone there. */
  stamp: CityStamp | undefined;
  onClose: () => void;
  onFind: () => void;
};

export function StampSheet({ city, stamp, onClose, onFind }: StampSheetProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const isDark = useColorScheme().colorScheme === "dark";
  const hasFont = useCardFonts();
  const { change } = useMatchFiltersActions();
  const { name, full } = getCityName(city, language);
  const countryCode = CITIES.find(({ id }) => id === city)?.country;
  const country = countryCode && COUNTRIES[countryCode][language];

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("stamps.close")}
          onPress={onClose}
          className="flex-1"
        />
        <View className="w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card px-5 pt-4">
          <SafeAreaView edges={["bottom"]}>
            <View className="items-center gap-3 pb-6">
              <Pressable
                role="button"
                testID="stamp-close"
                aria-label={t("stamps.close")}
                onPress={onClose}
                className="h-10 w-10 items-center justify-center self-end rounded-full bg-muted active:opacity-75"
              >
                <Icon as={X} size={18} />
              </Pressable>
              <StampArt
                city={city}
                size={176}
                date={stamp && toStampDate(stamp.stampedAt)}
                isPaperDark={isDark}
                missingColor={
                  stamp ? undefined : isDark ? "#8d86a0" : "#8f879d"
                }
                hasFont={hasFont}
              />
              <Text role="heading" className="text-center text-xl font-black">
                {full}
              </Text>
              <Text className="max-w-xs text-center text-sm font-semibold leading-5 text-muted-foreground">
                {!stamp
                  ? t("stamps.missingBody", { city: name })
                  : stamp.partner
                    ? t("stamps.from", { name: stamp.partner.name })
                    : t("stamps.fromGone")}
              </Text>
              {!stamp && countryCode && (
                <Button
                  testID="stamp-find"
                  className="mt-1 w-full"
                  onPress={() => {
                    // Cities are too small to search; a country finds people.
                    change({ place: countryCode });
                    onFind();
                  }}
                >
                  <Icon
                    as={Radar}
                    size={18}
                    className="text-primary-foreground"
                  />
                  <Text>{t("stamps.find", { country })}</Text>
                </Button>
              )}
            </View>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}
