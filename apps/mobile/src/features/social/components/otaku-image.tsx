import { Image, type ImageProps } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";

import { hasLoaded, rememberLoaded, waitForTurn } from "../gif/otaku-queue";

const MAX_TRIES = 4;

type OtakuImageProps = {
  url: string;
  isInMessage: boolean;
  /** Read aloud instead of the picture; without it the parent says it. */
  label?: string;
  style: ImageProps["style"];
  onLoad: (aspectRatio: number) => void;
};

/** A GIF from OtakuGIFs, which only lets them be loaded one by one. */
export function OtakuImage({
  url,
  isInMessage,
  label,
  style,
  onLoad,
}: OtakuImageProps) {
  const reducedMotion = useReducedMotion();
  const [isMyTurn, setIsMyTurn] = useState(() => hasLoaded(url));
  const [failures, setFailures] = useState(0);
  const gaveUp = failures >= MAX_TRIES;

  useEffect(() => {
    if (isMyTurn || gaveUp) return;
    return waitForTurn(url, isInMessage, () => setIsMyTurn(true));
  }, [gaveUp, isInMessage, isMyTurn, url]);

  if (!isMyTurn || gaveUp) {
    return (
      <View
        style={style as object}
        className="items-center justify-center bg-muted"
      >
        {gaveUp ? (
          <Icon as={ImageOff} size={20} className="text-muted-foreground" />
        ) : (
          <ActivityIndicator size="small" />
        )}
      </View>
    );
  }
  return (
    <Image
      source={url}
      autoplay={!reducedMotion}
      style={style}
      contentFit="cover"
      accessible={label !== undefined}
      accessibilityLabel={label}
      onLoad={({ source: { width, height } }) => {
        rememberLoaded(url);
        onLoad(width > 0 && height > 0 ? width / height : 1);
      }}
      onError={() => {
        setFailures((count) => count + 1);
        setIsMyTurn(false);
      }}
    />
  );
}
