import type { CityId } from "@ie307/contracts";
import { MapPin } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { CityMap } from "@/components/city-map";
import { CitySheet } from "@/components/city-sheet";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";

/** The sheet saves the city itself, so there is nothing to pass on. */
export function CityStep({ city }: { city: CityId | null }) {
  const { t, i18n } = useTranslation();
  const [isChoosing, setIsChoosing] = useState(false);
  const picked =
    city && getCityName(city, toAppLanguage(i18n.resolvedLanguage));

  return (
    <View className="gap-4">
      <View className="h-[200px] justify-end overflow-hidden rounded-3xl p-2.5">
        <CityMap pinKey={city} />
        {picked && (
          <View
            testID="setup-city"
            className="rounded-2xl bg-card px-3.5 py-2.5"
          >
            <Text className="text-[15px] font-extrabold">{picked.name}</Text>
            <Text className="text-xs font-semibold text-muted-foreground">
              {picked.country}
            </Text>
          </View>
        )}
      </View>
      <Button
        testID="setup-city-choose"
        variant={city ? "secondary" : "default"}
        onPress={() => setIsChoosing(true)}
        className="h-13 sm:h-13"
      >
        <Icon as={MapPin} size={18} strokeWidth={2.5} />
        <Text>{t(city ? "setup.city.change" : "setup.city.choose")}</Text>
      </Button>
      <CitySheet visible={isChoosing} onClose={() => setIsChoosing(false)} />
    </View>
  );
}
