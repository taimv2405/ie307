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

import { SearchField } from "@/components/search-field";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { TrayTabs } from "./tray-tabs";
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
      <TrayTabs
        value={searching ? null : tab}
        onValueChange={setTab}
        tabs={TABS.map((id) => ({
          id,
          label: t(`social.chat.tray.categories.${id}`),
          icon: (
            <Icon
              as={TAB_ICONS[id]}
              size={18}
              className={
                id === tab && !searching
                  ? "text-primary"
                  : "text-muted-foreground"
              }
            />
          ),
        }))}
        testIDPrefix="emoji-tab"
      />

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
