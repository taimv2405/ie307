// Lucian UX/UI Prompt #020 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#020

import { Palette } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import {
  APP_THEMES,
  type AppTheme,
  type ThemeColors,
  THEMES,
} from "@/lib/theme";
import { useAppThemeStore } from "@/lib/theme/app-theme";

const GAP = 8;
const TILE_HEIGHT = 76;
const NAME_HEIGHT = 18;

/** Picks the colors of the app; every choice shows a small screen in them. */
export function AppThemeRow() {
  const { t } = useTranslation();
  const scheme = useColorScheme().colorScheme ?? "light";
  const theme = useAppThemeStore((state) => state.theme);
  const { choose } = useAppThemeStore((state) => state.actions);
  const ms = useMotionMs();
  const [width, setWidth] = useState(0);

  const chosen = APP_THEMES.indexOf(theme);
  const tileWidth = (width - GAP * (APP_THEMES.length - 1)) / APP_THEMES.length;

  return (
    <View className="gap-3.5 py-4">
      <View className="flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
          <Icon
            as={Palette}
            size={18}
            className="text-primary-container-foreground"
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-bold">{t("settings.theme.title")}</Text>
          <View style={{ height: NAME_HEIGHT, overflow: "hidden" }}>
            <Animated.View
              style={{
                transform: [{ translateY: -chosen * NAME_HEIGHT }],
                transitionProperty: "transform",
                transitionDuration: ms(500),
                transitionTimingFunction: LUCIAN_SPRING,
              }}
            >
              {APP_THEMES.map((id) => (
                <Text
                  key={id}
                  aria-hidden={id !== theme}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  className="text-xs text-muted-foreground"
                  style={{ height: NAME_HEIGHT, lineHeight: NAME_HEIGHT }}
                >
                  {t(`settings.theme.options.${id}`)}
                </Text>
              ))}
            </Animated.View>
          </View>
        </View>
      </View>

      <View
        role="radiogroup"
        aria-label={t("settings.theme.title")}
        className="flex-row"
        style={{ gap: GAP }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {APP_THEMES.map((id) => (
          <ThemeTile
            key={id}
            id={id}
            colors={THEMES[id][scheme]}
            isChosen={id === theme}
            onChoose={() => choose(id)}
          />
        ))}
        {width > 0 && (
          <Animated.View
            style={{
              position: "absolute",
              left: -3,
              top: -3,
              width: tileWidth + 6,
              height: TILE_HEIGHT + 6,
              borderRadius: 19,
              borderWidth: 2.5,
              borderColor: THEMES[theme][scheme].primary,
              pointerEvents: "none",
              transform: [{ translateX: chosen * (tileWidth + GAP) }],
              transitionProperty: "transform",
              transitionDuration: ms(550),
              transitionTimingFunction: LUCIAN_SPRING,
            }}
          ></Animated.View>
        )}
      </View>
    </View>
  );
}

type ThemeTileProps = {
  id: AppTheme;
  colors: ThemeColors;
  isChosen: boolean;
  onChoose: () => void;
};

function ThemeTile({ id, colors, isChosen, onChoose }: ThemeTileProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Animated.View
      style={{
        flex: 1,
        transform: [{ scale: isPressed ? 0.94 : 1 }],
        transitionProperty: "transform",
        transitionDuration: ms(300),
        transitionTimingFunction: LUCIAN_EASE,
      }}
    >
      <Pressable
        role="radio"
        testID={`theme-${id}`}
        aria-checked={isChosen}
        aria-label={t(`settings.theme.options.${id}`)}
        onPress={onChoose}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={{
          height: TILE_HEIGHT,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.outline,
          backgroundColor: colors.background,
          padding: 7,
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            height: 30,
            borderRadius: 9,
            borderWidth: 1,
            borderColor: colors.outline,
            backgroundColor: colors.card,
            paddingHorizontal: 6,
            justifyContent: "center",
            gap: 4,
          }}
        >
          <View
            style={{
              width: "70%",
              height: 5,
              borderRadius: 3,
              backgroundColor: colors.foreground,
            }}
          />
          <View
            style={{
              width: "45%",
              height: 5,
              borderRadius: 3,
              backgroundColor: colors.primaryContainer,
            }}
          />
        </View>
        <View
          style={{
            height: 22,
            borderRadius: 8,
            backgroundColor: colors.primary,
            borderBottomWidth: 3,
            borderBottomColor: colors.primaryEdge,
          }}
        />
      </Pressable>
    </Animated.View>
  );
}
