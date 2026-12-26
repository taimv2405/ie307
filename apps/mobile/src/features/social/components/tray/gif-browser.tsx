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

import { TrayTabs } from "./tray-tabs";
import type { Gif } from "../../gif/gif";
import { isGifSearchEnabled, searchGifs } from "../../gif/giphy";
import {
  fetchMoodGifs,
  getOtakuGifUrl,
  GIF_MOODS,
  type GifMood,
} from "../../gif/otaku-gifs";
import { OtakuImage } from "../otaku-image";

/** GIPHY's free key allows 100 requests an hour, so typing must settle first. */
const TYPING_PAUSE_MS = 450;
const TOO_MANY_REQUESTS = 429;
const GIF_MOOD_LIST = Object.keys(GIF_MOODS) as GifMood[];

type GifBrowserProps = {
  onPick: (gif: Gif) => void;
};

export function GifBrowser({ onPick }: GifBrowserProps) {
  return isGifSearchEnabled ? (
    <GifSearch onPick={onPick} />
  ) : (
    <MoodGifs onPick={onPick} />
  );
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

function GifSearch({ onPick }: GifBrowserProps) {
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
          <GifColumns key={settledQuery} gifs={gifs.data} onPick={onPick} />
        ) : (
          <Text className="flex-1 px-4 py-8 text-center text-sm text-muted-foreground">
            {t("social.chat.tray.noResults", { query: settledQuery })}
          </Text>
        )
      ) : gifs.isError ? (
        <GifError
          message={t(
            isLimited
              ? "social.chat.tray.gifLimit"
              : "social.chat.tray.gifFailed",
          )}
          onRetry={() => void gifs.refetch()}
        />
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

function MoodGifs({ onPick }: GifBrowserProps) {
  const { t } = useTranslation();
  const [mood, setMood] = useState<GifMood>("hello");
  const gifs = useQuery({
    queryKey: ["otakuGifs", mood],
    queryFn: () => fetchMoodGifs(mood),
    staleTime: Infinity,
    retry: 1,
  });

  return (
    <View className="flex-1 gap-2">
      <TrayTabs
        value={mood}
        onValueChange={setMood}
        tabs={GIF_MOOD_LIST.map((id) => ({
          id,
          label: t(`social.chat.tray.moods.${id}`),
          icon: (
            <Text className="text-xl leading-7" allowFontScaling={false}>
              {GIF_MOODS[id].emoji}
            </Text>
          ),
        }))}
        testIDPrefix="gif-mood"
      />
      <Text className="px-1 text-[13px] font-extrabold">
        {t(`social.chat.tray.moods.${mood}`)}
      </Text>
      {gifs.data ? (
        <GifColumns key={mood} gifs={gifs.data} onPick={onPick} />
      ) : gifs.isError ? (
        <GifError
          message={t("social.chat.tray.gifFailed")}
          onRetry={() => void gifs.refetch()}
        />
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}
      <Text className="text-center text-[11px] text-muted-foreground">
        {t("social.chat.tray.moodCredit")}
      </Text>
    </View>
  );
}

type GifColumnsProps = { gifs: Gif[]; onPick: (gif: Gif) => void };

function GifColumns({ gifs, onPick }: GifColumnsProps) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="flex-row gap-2"
    >
      {toColumns(gifs).map((column, index) => (
        <View key={index} className="flex-1 gap-2">
          {column.map((gif) => (
            <GifTile key={gif.id} gif={gif} onPress={() => onPick(gif)} />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

type GifTileProps = { gif: Gif; onPress: () => void };

function GifTile({ gif, onPress }: GifTileProps) {
  const { t } = useTranslation();
  const [isShown, setIsShown] = useState(false);
  const isOtaku = getOtakuGifUrl(gif.id) !== null;

  return (
    <Pressable
      role="button"
      testID={`gif-${gif.id}`}
      aria-label={gif.title || t("social.chat.gif")}
      // Nobody wants to send a GIF they have not seen yet.
      disabled={!isShown}
      onPress={onPress}
      className="overflow-hidden rounded-xl bg-muted active:opacity-70"
    >
      {isOtaku ? (
        <OtakuImage
          url={gif.url}
          isInMessage={false}
          style={{ width: "100%", aspectRatio: gif.aspectRatio }}
          onLoad={() => setIsShown(true)}
        />
      ) : (
        <Image
          source={gif.url}
          style={{ width: "100%", aspectRatio: gif.aspectRatio }}
          contentFit="cover"
          accessible={false}
          onLoad={() => setIsShown(true)}
        />
      )}
    </Pressable>
  );
}

type GifErrorProps = { message: string; onRetry: () => void };

function GifError({ message, onRetry }: GifErrorProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-1 items-center justify-center gap-3 px-4">
      <Text className="text-center text-sm text-muted-foreground">
        {message}
      </Text>
      <Button size="sm" variant="secondary" onPress={onRetry}>
        <Text>{t("sync.error.retry")}</Text>
      </Button>
    </View>
  );
}
