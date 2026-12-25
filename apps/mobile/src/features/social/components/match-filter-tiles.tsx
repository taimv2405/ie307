import {
  isMatchConditionSet,
  MATCH_CONDITIONS,
  type MatchCondition,
  type MatchFilters,
} from "@ie307/contracts";
import {
  GraduationCap,
  Heart,
  type LucideIcon,
  MapPin,
  Target,
} from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { useFilterLabels } from "../use-filter-labels";

export const CONDITION_ICONS: Record<MatchCondition, LucideIcon> = {
  levels: GraduationCap,
  place: MapPin,
  goal: Target,
  interests: Heart,
};

const ROWS = [MATCH_CONDITIONS.slice(0, 2), MATCH_CONDITIONS.slice(2)];

type MatchFilterTilesProps = {
  filters: MatchFilters;
  disabled: boolean;
  onOpen: (condition: MatchCondition) => void;
};

/** Every condition with its current value; the ones in use stand out. */
export function MatchFilterTiles({
  filters,
  disabled,
  onOpen,
}: MatchFilterTilesProps) {
  const { getName, getValue } = useFilterLabels();

  return (
    <View className={cn("gap-2", disabled && "opacity-50")}>
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((condition) => {
            const isSet = isMatchConditionSet(filters, condition);
            const name = getName(condition);
            const value = getValue(filters, condition);
            return (
              <Pressable
                key={condition}
                role="button"
                testID={`match-filter-${condition}`}
                aria-label={`${name}: ${value}`}
                disabled={disabled}
                onPress={() => onOpen(condition)}
                className={cn(
                  "h-[54px] min-w-0 flex-1 flex-row items-center gap-2.5 rounded-2xl border-2 px-2.5 active:opacity-75",
                  isSet
                    ? "border-primary bg-primary-container"
                    : "border-outline bg-card",
                  Platform.select({
                    web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  }),
                )}
              >
                <View
                  className={cn(
                    "h-8 w-8 items-center justify-center rounded-xl",
                    isSet ? "bg-primary" : "bg-muted",
                  )}
                >
                  <Icon
                    as={CONDITION_ICONS[condition]}
                    size={17}
                    strokeWidth={2.5}
                    className={
                      isSet ? "text-primary-foreground" : "text-primary"
                    }
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.2}
                    className={cn(
                      "text-[11px] font-bold leading-[14px]",
                      isSet
                        ? "text-primary-container-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.2}
                    className={cn(
                      "text-[13px] font-extrabold leading-[18px]",
                      isSet && "text-primary-container-foreground",
                    )}
                  >
                    {value}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
