import { Check, Palette } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { toast } from "sonner-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useLearningPreferences } from "@/lib/learning/preferences";

const THEME_SWATCHES = [
  { id: "ocean", color: "#0F7AD9", available: true },
  { id: "emerald", color: "#119C72", available: false },
  { id: "violet", color: "#6A57F2", available: false },
  { id: "amber", color: "#E68A1E", available: false },
] as const;

export function AppThemeRow() {
  const { t } = useTranslation();
  const { appTheme } = useLearningPreferences();

  return (
    <View className="flex-row items-center justify-between gap-3 py-4">
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
          <Icon
            as={Palette}
            size={18}
            className="text-primary-container-foreground"
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-bold">{t("settings.theme.title")}</Text>
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {t(`settings.theme.options.${appTheme}`)}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        {THEME_SWATCHES.map((swatch) => {
          const selected = swatch.id === appTheme;
          return (
            <Pressable
              key={swatch.id}
              role="button"
              hitSlop={4}
              aria-label={t(`settings.theme.options.${swatch.id}`)}
              onPress={() => {
                if (!swatch.available) {
                  toast(t("settings.theme.comingSoon"));
                }
              }}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: swatch.color,
                opacity: swatch.available ? 1 : 0.45,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: selected ? 2.5 : 0,
                borderColor: "#FFFFFF",
              }}
            >
              {selected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
