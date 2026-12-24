import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Text } from "@/components/ui/text";

import { getStickerUrl } from "../emoji/emoji";
import { fetchGif, isGifSearchEnabled } from "../gif/giphy";

const STICKER_SIZE = 128;
const GIF_WIDTH = 220;
const GIF_MAX_HEIGHT = 280;

type StickerProps = { stickerId: string; emoji: string };

export function Sticker({ stickerId, emoji }: StickerProps) {
  const reducedMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <Text className="text-6xl leading-[72px]" allowFontScaling={false}>
        {emoji}
      </Text>
    );
  }
  return (
    <Image
      source={getStickerUrl(stickerId, reducedMotion ? "still" : "animated")}
      placeholder={getStickerUrl(stickerId, "still")}
      placeholderContentFit="contain"
      style={{ width: STICKER_SIZE, height: STICKER_SIZE }}
      contentFit="contain"
      accessibilityLabel={emoji}
      onError={() => setFailed(true)}
    />
  );
}

export function GifPicture({ gifId }: { gifId: string }) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const gif = useQuery({
    queryKey: ["giphy", "gif", gifId],
    queryFn: () => fetchGif(gifId),
    enabled: isGifSearchEnabled,
    staleTime: Infinity,
    retry: 1,
  });

  if (!gif.data) {
    return (
      <View
        style={{ width: GIF_WIDTH, height: 124 }}
        className="items-center justify-center rounded-2xl border border-outline bg-muted px-4"
      >
        {gif.isLoading ? (
          <ActivityIndicator />
        ) : (
          <Text className="text-center text-xs font-bold text-muted-foreground">
            {t("social.chat.gifMissing")}
          </Text>
        )}
      </View>
    );
  }
  return (
    <Image
      source={gif.data.url}
      autoplay={!reducedMotion}
      style={{
        width: GIF_WIDTH,
        height: Math.min(GIF_WIDTH / gif.data.aspectRatio, GIF_MAX_HEIGHT),
        borderRadius: 16,
      }}
      contentFit="cover"
      accessibilityLabel={gif.data.title || t("social.chat.gif")}
    />
  );
}
