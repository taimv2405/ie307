// Lucian UX/UI Prompt #477 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#477

import { Image } from "expo-image";
import {
  Cat,
  Clock,
  Flag,
  Hand,
  Heart,
  Lightbulb,
  type LucideIcon,
  Plane,
  Smile,
  Trophy,
  Utensils,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Platform, Pressable, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { SearchField } from "@/components/search-field";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import {
  type Emoji,
  EMOJI_BY_CATEGORY,
  EMOJI_CATEGORIES,
  type EmojiCategory,
  findEmoji,
  getStickerUrl,
  searchEmoji,
} from "../../emoji/emoji";
import { rememberEmoji, useRecentEmoji } from "../../emoji/recent-emoji";

const SLIDE = cubicBezier(0.34, 1.35, 0.5, 1);

const TABS = ["recent", ...EMOJI_CATEGORIES] as const;
type Tab = "recent" | EmojiCategory;

const TAB_ICONS: Record<Tab, LucideIcon> = {
  recent: Clock,
  smileys: Smile,
  people: Hand,
  nature: Cat,
  food: Utensils,
  travel: Plane,
  activities: Trophy,
  objects: Lightbulb,
  symbols: Heart,
  flags: Flag,
};

const CELL = { emoji: 44, sticker: 72 } as const;

type EmojiBrowserProps = {
  /** Stickers are the emoji that also have an animated version. */
  mode: "emoji" | "sticker";
  onPick: (emoji: Emoji) => void;
};

export function EmojiBrowser({ mode, onPick }: EmojiBrowserProps) {
  const { t } = useTranslation();
  const recent = useRecentEmoji();
  const [tab, setTab] = useState<Tab>("smileys");
  const [query, setQuery] = useState("");
  const [width, setWidth] = useState(0);

  const searching = query.trim().length > 0;
  const found = searching
    ? searchEmoji(query)
    : tab === "recent"
      ? recent.flatMap((character) => findEmoji(character) ?? [])
      : EMOJI_BY_CATEGORY[tab];
  const items =
    mode === "sticker" ? found.filter((item) => item.stickerId) : found;
  const columns = Math.max(4, Math.floor(width / CELL[mode]));

  function pick(item: Emoji) {
    rememberEmoji(item.emoji);
    onPick(item);
  }

  return (
    <View className="flex-1 gap-2">
      <SearchField
        testID={`${mode}-search`}
        value={query}
        onChangeText={setQuery}
        placeholder={t(
          mode === "emoji"
            ? "social.chat.tray.searchEmoji"
            : "social.chat.tray.searchSticker",
        )}
        clearLabel={t("social.chat.tray.clearSearch")}
      />
      <CategoryTabs value={searching ? null : tab} onValueChange={setTab} />

      <View
        className="flex-1"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <FlatList
            // A new list starts at the top, and columns can't change in place.
            key={`${searching ? "search" : tab}-${columns}`}
            data={items}
            numColumns={columns}
            showsVerticalScrollIndicator={false}
            keyExtractor={(item) => item.emoji}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={columns * 5}
            windowSize={5}
            renderItem={({ item }) => (
              <EmojiCell
                item={item}
                mode={mode}
                size={width / columns}
                onPress={() => pick(item)}
              />
            )}
            ListEmptyComponent={
              <Text className="px-4 py-8 text-center text-sm text-muted-foreground">
                {searching
                  ? t("social.chat.tray.noResults", { query: query.trim() })
                  : t("social.chat.tray.noRecent")}
              </Text>
            }
          />
        )}
      </View>

      {mode === "sticker" && (
        <Text className="text-center text-[11px] text-muted-foreground">
          {t("social.chat.tray.stickerCredit")}
        </Text>
      )}
    </View>
  );
}

type CategoryTabsProps = {
  value: Tab | null;
  onValueChange: (tab: Tab) => void;
};

function CategoryTabs({ value, onValueChange }: CategoryTabsProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const step = 100 / TABS.length;

  return (
    <View role="tablist" className="h-9 flex-row">
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          width: `${step}%`,
          left: `${Math.max(0, value ? TABS.indexOf(value) : 0) * step}%`,
          opacity: value ? 1 : 0,
          transitionProperty: ["left", "opacity"],
          transitionDuration: [ms(450), ms(200)],
          transitionTimingFunction: SLIDE,
        }}
      >
        <View className="flex-1 rounded-xl bg-primary-container" />
      </Animated.View>
      {TABS.map((tab) => (
        <Pressable
          key={tab}
          role="tab"
          testID={`emoji-tab-${tab}`}
          aria-selected={tab === value}
          aria-label={t(`social.chat.tray.categories.${tab}`)}
          onPress={() => onValueChange(tab)}
          className="flex-1 items-center justify-center active:opacity-60"
        >
          <Icon
            as={TAB_ICONS[tab]}
            size={18}
            className={tab === value ? "text-primary" : "text-muted-foreground"}
          />
        </Pressable>
      ))}
    </View>
  );
}

type EmojiCellProps = {
  item: Emoji;
  mode: "emoji" | "sticker";
  size: number;
  onPress: () => void;
};

function EmojiCell({ item, mode, size, onPress }: EmojiCellProps) {
  return (
    <Pressable
      role="button"
      testID={`${mode}-${item.emoji}`}
      aria-label={item.emoji}
      onPress={onPress}
      style={{ width: size, height: mode === "emoji" ? CELL.emoji : size }}
      className={cn(
        "items-center justify-center rounded-xl active:bg-muted",
        Platform.select({ web: "transition-transform hover:scale-110" }),
      )}
    >
      {mode === "sticker" && item.stickerId ? (
        <Image
          source={getStickerUrl(item.stickerId, "still")}
          recyclingKey={item.stickerId}
          style={{ width: size - 16, height: size - 16 }}
          contentFit="contain"
          accessible={false}
        />
      ) : (
        <Text className="text-[27px] leading-9" allowFontScaling={false}>
          {item.emoji}
        </Text>
      )}
    </Pressable>
  );
}
