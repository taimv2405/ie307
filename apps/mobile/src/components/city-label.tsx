import type { CityId } from "@ie307/contracts";
import { MapPin } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { getCityDistanceKm, getCityName } from "@/lib/location/cities";
import { cn } from "@/lib/utils";

type CityLabelProps = {
  city: CityId;
  /** Adds how far it is from the learner's own city, when they have set one. */
  showDistance?: boolean;
  className?: string;
};

export function CityLabel({
  city,
  showDistance = false,
  className,
}: CityLabelProps) {
  const { t, i18n } = useTranslation();
  const myCity = useAuthUser()?.city ?? null;
  const language = toAppLanguage(i18n.resolvedLanguage);
  const parts = [getCityName(city, language).full];

  if (showDistance && myCity) {
    parts.push(
      myCity === city
        ? t("social.place.sameCity")
        : t("social.place.away", {
            km: getCityDistanceKm(myCity, city).toLocaleString(language),
          }),
    );
  }

  return (
    <View className="min-w-0 shrink flex-row items-center gap-1">
      <Icon
        as={MapPin}
        size={12}
        strokeWidth={2.5}
        className={cn("text-muted-foreground", className)}
      />
      <Text
        numberOfLines={1}
        className={cn(
          "shrink text-xs font-semibold text-muted-foreground",
          className,
        )}
      >
        {parts.join(" · ")}
      </Text>
    </View>
  );
}
