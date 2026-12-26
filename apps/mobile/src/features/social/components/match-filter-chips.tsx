// Lucian UX/UI Prompt #336 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#336

import {
  isMatchConditionSet,
  type MatchCondition,
  type MatchFilters,
} from "@ie307/contracts";
import {
  ChevronDown,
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

/** The place comes first, right below the map that it moves. */
const ROWS = [
  ["place", "levels"],
  ["goal", "interests"],
] as const satisfies readonly MatchCondition[][];

type MatchFilterChipsProps = {
  filters: MatchFilters;
  disabled: boolean;
  onOpen: (condition: MatchCondition) => void;
};

/** Every condition with its current value; the ones in use stand out. */
export function MatchFilterChips({
  filters,
  disabled,
  onOpen,
}: MatchFilterChipsProps) {
  const { getName, getValue } = useFilterLabels();

  return (
    <View className={cn("gap-2", disabled && "opacity-50")}>
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((condition) => {
            const isSet = isMatchConditionSet(filters, condition);
            const value = getValue(filters, condition);
            const color = isSet
              ? "text-primary-container-foreground"
              : "text-primary";
            return (
              <Pressable
                key={condition}
                role="button"
                testID={`match-filter-${condition}`}
                aria-label={`${getName(condition)}: ${value}`}
                disabled={disabled}
                onPress={() => onOpen(condition)}
                className={cn(
                  "h-11 min-w-0 flex-1 flex-row items-center gap-2 rounded-full border-2 px-3 active:opacity-75",
                  isSet
                    ? "border-primary bg-primary-container"
                    : "border-outline bg-card",
                  Platform.select({
                    web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  }),
                )}
              >
                <Icon
                  as={CONDITION_ICONS[condition]}
                  size={16}
                  strokeWidth={2.5}
                  className={color}
                />
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  className={cn(
                    "min-w-0 flex-1 text-[13px] font-extrabold",
                    isSet && "text-primary-container-foreground",
                  )}
                >
                  {value}
                </Text>
                <Icon
                  as={ChevronDown}
                  size={15}
                  strokeWidth={2.5}
                  className={isSet ? color : "text-muted-foreground"}
                />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
