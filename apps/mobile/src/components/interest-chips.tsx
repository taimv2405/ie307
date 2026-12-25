// Lucian UX/UI Prompt #019 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#019

import { type InterestId, INTERESTS } from "@ie307/contracts";
import {
  BookImage,
  BookOpen,
  Camera,
  Cat,
  Check,
  ChefHat,
  Clapperboard,
  Dumbbell,
  Gamepad2,
  Landmark,
  Laptop,
  Leaf,
  type LucideIcon,
  Music,
  Plane,
  Shirt,
  Soup,
  Sparkles,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const INTEREST_ICONS: Record<InterestId, LucideIcon> = {
  anime: Sparkles,
  manga: BookImage,
  music: Music,
  movies: Clapperboard,
  games: Gamepad2,
  books: BookOpen,
  food: Soup,
  cooking: ChefHat,
  travel: Plane,
  culture: Landmark,
  sports: Dumbbell,
  technology: Laptop,
  photography: Camera,
  fashion: Shirt,
  pets: Cat,
  nature: Leaf,
};

const shake = {
  "0%": { transform: [{ translateX: 0 }] },
  "20%": { transform: [{ translateX: -4 }] },
  "40%": { transform: [{ translateX: 4 }] },
  "60%": { transform: [{ translateX: -3 }] },
  "80%": { transform: [{ translateX: 3 }] },
  "100%": { transform: [{ translateX: 0 }] },
};

type InterestChipsProps = {
  label: string;
  value: readonly InterestId[];
  onChange: (value: InterestId[]) => void;
  /** Without one, any number can be picked. */
  max?: number;
  disabled?: boolean;
};

/** Lets the learner pick interests; a chip that is over the limit shakes. */
export function InterestChips({
  label,
  value,
  onChange,
  max = INTERESTS.length,
  disabled = false,
}: InterestChipsProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [refused, setRefused] = useState<{
    id: InterestId;
    times: number;
  } | null>(null);

  function toggle(id: InterestId) {
    if (value.includes(id)) {
      onChange(value.filter((item) => item !== id));
    } else if (value.length < max) {
      onChange([...value, id]);
    } else {
      setRefused((last) => ({ id, times: (last?.times ?? 0) + 1 }));
    }
  }

  return (
    <View role="group" aria-label={label} className="flex-row flex-wrap gap-2">
      {INTERESTS.map((id) => {
        const isPicked = value.includes(id);
        const refusals = refused?.id === id ? refused.times : 0;
        return (
          <Animated.View
            key={`${id}-${refusals}`}
            style={
              refusals > 0 && {
                animationName: shake,
                animationDuration: ms(350),
              }
            }
          >
            <Pressable
              role="checkbox"
              testID={`interest-${id}`}
              aria-checked={isPicked}
              disabled={disabled}
              onPress={() => toggle(id)}
              className={cn(
                "h-11 flex-row items-center gap-1.5 rounded-full border-2 px-3.5 active:opacity-75",
                isPicked
                  ? "border-primary bg-primary"
                  : "border-outline bg-background",
                Platform.select({
                  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                }),
              )}
            >
              <Icon
                as={isPicked ? Check : INTEREST_ICONS[id]}
                size={15}
                strokeWidth={2.5}
                className={
                  isPicked ? "text-primary-foreground" : "text-muted-foreground"
                }
              />
              <Text
                className={cn(
                  "text-[13px] font-bold",
                  isPicked && "text-primary-foreground",
                )}
              >
                {t(`interests.${id}`)}
              </Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Interests to read, not to pick. */
export function InterestTags({ ids }: { ids: readonly InterestId[] }) {
  const { t } = useTranslation();

  return (
    <View className="flex-row flex-wrap gap-2">
      {ids.map((id) => (
        <View
          key={id}
          className="flex-row items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5"
        >
          <Icon
            as={INTEREST_ICONS[id]}
            size={13}
            strokeWidth={2.5}
            className="text-primary"
          />
          <Text className="text-xs font-bold text-foreground">
            {t(`interests.${id}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}
