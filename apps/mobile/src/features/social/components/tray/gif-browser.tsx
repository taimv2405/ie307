import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";

import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api";
import { toAppLanguage } from "@/lib/i18n";

import { type Gif, isGifSearchEnabled, searchGifs } from "../../gif/giphy";

/** GIPHY's free key allows 100 requests an hour, so typing must settle first. */
const TYPING_PAUSE_MS = 450;
const TOO_MANY_REQUESTS = 429;

type GifBrowserProps = {
  onPick: (gif: Gif) => void;
  onOpenStickers: () => void;
};

export function GifBrowser({ onPick, onOpenStickers }: GifBrowserProps) {
  const { t } = useTranslation();

  if (!isGifSearchEnabled) {
    return (
      <View
        testID="gif-off"
        className="flex-1 items-center justify-center gap-2 px-4"
      >
        <Text className="text-center text-base font-extrabold">
          {t("social.chat.tray.gifOff")}
        </Text>
        <Text className="text-center text-sm text-muted-foreground">
          {t("social.chat.tray.gifOffHint")}
        </Text>
        {__DEV__ && (
          <Text className="text-center text-xs text-muted-foreground">
            {t("social.chat.tray.gifOffDev")}
          </Text>
        )}
        <Button
          size="sm"
          variant="secondary"
          className="mt-2"
          onPress={onOpenStickers}
        >
          <Text>{t("social.chat.tray.openStickers")}</Text>
        </Button>
      </View>
    );
  }

  return <GifSearch onPick={onPick} />;
}

/** Splits the GIFs over two columns, always adding to the shorter one. */
function toColumns(gifs: Gif[]) {
  const columns: { gifs: Gif[]; height: number }[] = [
    { gifs: [], height: 0 },
    { gifs: [], height: 0 },
  ];
  for (const gif of gifs) {
    const [left, right] = columns;
    const shorter = left.height <= right.height ? left : right;
    shorter.gifs.push(gif);
    shorter.height += 1 / gif.aspectRatio;
  }
  return columns.map((column) => column.gifs);
}

function GifSearch({ onPick }: { onPick: (gif: Gif) => void }) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const [query, setQuery] = useState("");
  const [settledQuery, setSettledQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(
      () => setSettledQuery(query.trim()),
      TYPING_PAUSE_MS,
    );
    return () => clearTimeout(timer);
  }, [query]);

  const gifs = useQuery({
    queryKey: ["giphy", "search", settledQuery, language],
    queryFn: () => searchGifs(settledQuery, language),
    staleTime: 5 * 60_000,
  });
  const isLimited =
    gifs.error instanceof ApiError && gifs.error.status === TOO_MANY_REQUESTS;

  return (
    <View className="flex-1 gap-2">
      <SearchField
        testID="gif-search"
        value={query}
        onChangeText={setQuery}
        placeholder={t("social.chat.tray.searchGif")}
        clearLabel={t("social.chat.tray.clearSearch")}
      />
      {gifs.data ? (
        gifs.data.length > 0 ? (
          <ScrollView
            key={settledQuery}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="flex-row gap-2"
          >
            {toColumns(gifs.data).map((column, index) => (
              <View key={index} className="flex-1 gap-2">
                {column.map((gif) => (
                  <Pressable
                    key={gif.id}
                    role="button"
                    testID={`gif-${gif.id}`}
                    aria-label={gif.title || t("social.chat.gif")}
                    onPress={() => onPick(gif)}
                    className="overflow-hidden rounded-xl bg-muted active:opacity-70"
                  >
                    <Image
                      source={gif.url}
                      style={{ width: "100%", aspectRatio: gif.aspectRatio }}
                      contentFit="cover"
                      accessible={false}
                    />
                  </Pressable>
                ))}
              </View>
            ))}
          </ScrollView>
        ) : (
          <Text className="flex-1 px-4 py-8 text-center text-sm text-muted-foreground">
            {t("social.chat.tray.noResults", { query: settledQuery })}
          </Text>
        )
      ) : gifs.isError ? (
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <Text className="text-center text-sm text-muted-foreground">
            {t(
              isLimited
                ? "social.chat.tray.gifLimit"
                : "social.chat.tray.gifFailed",
            )}
          </Text>
          <Button
            size="sm"
            variant="secondary"
            onPress={() => void gifs.refetch()}
          >
            <Text>{t("sync.error.retry")}</Text>
          </Button>
        </View>
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}
      <Text className="text-center text-[11px] font-bold text-muted-foreground">
        {t("social.chat.tray.gifCredit")}
      </Text>
    </View>
  );
}
