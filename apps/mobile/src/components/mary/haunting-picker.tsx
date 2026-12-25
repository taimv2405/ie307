import { MARY_HAUNTINGS, type MaryHaunting } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { CallerPicture } from "./caller-picture";

type HauntingPickerProps = {
  value: MaryHaunting;
  onChange: (haunting: MaryHaunting) => void;
  isDisabled?: boolean;
};

export function HauntingPicker({
  value,
  onChange,
  isDisabled = false,
}: HauntingPickerProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-2">
      <Text className="text-[13px] font-bold leading-[18px] text-muted-foreground">
        {t("mary.haunting.title")}
      </Text>
      <View
        role="radiogroup"
        aria-label={t("mary.haunting.title")}
        className="flex-row gap-2"
      >
        {MARY_HAUNTINGS.map((haunting) => (
          <Pressable
            key={haunting}
            role="radio"
            testID={`haunting-${haunting}`}
            aria-checked={value === haunting}
            disabled={isDisabled}
            onPress={() => onChange(haunting)}
            className={cn(
              "min-w-0 flex-1 flex-row items-center gap-2.5 rounded-2xl border-2 px-2.5 py-2 active:opacity-70",
              value === haunting
                ? "border-warm bg-white/15"
                : "border-transparent bg-white/5",
            )}
          >
            <View className="h-11 w-9 items-center justify-center overflow-hidden">
              <CallerPicture
                haunting={haunting}
                height={haunting === "ghost" ? 44 : 34}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-sm font-black leading-5">
                {t(`mary.haunting.${haunting}.name`)}
              </Text>
              <Text className="text-xs leading-4 text-muted-foreground">
                {t(`mary.haunting.${haunting}.hint`)}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
