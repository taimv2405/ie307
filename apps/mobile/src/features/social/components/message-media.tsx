import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Text } from "@/components/ui/text";

import { OtakuImage } from "./otaku-image";
import { getStickerUrl } from "../emoji/emoji";
import { fetchGif, isGifSearchEnabled } from "../gif/giphy";
import { getOtakuGifUrl, OTAKU_ASPECT_RATIO } from "../gif/otaku-gifs";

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
  const otakuUrl = getOtakuGifUrl(gifId);
  return otakuUrl ? (
    <OtakuPicture key={otakuUrl} url={otakuUrl} />
  ) : (
    <GiphyPicture gifId={gifId} />
  );
}

function getGifStyle(aspectRatio: number) {
  return {
    width: GIF_WIDTH,
    height: Math.min(GIF_WIDTH / aspectRatio, GIF_MAX_HEIGHT),
    borderRadius: 16,
  };
}

function OtakuPicture({ url }: { url: string }) {
  const { t } = useTranslation();
  const [aspectRatio, setAspectRatio] = useState(OTAKU_ASPECT_RATIO);

  return (
    <OtakuImage
      url={url}
      isInMessage
      label={t("social.chat.gif")}
      style={getGifStyle(aspectRatio)}
      onLoad={setAspectRatio}
    />
  );
}

function GiphyPicture({ gifId }: { gifId: string }) {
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
      style={getGifStyle(gif.data.aspectRatio)}
      contentFit="cover"
      accessibilityLabel={gif.data.title || t("social.chat.gif")}
    />
  );
}
