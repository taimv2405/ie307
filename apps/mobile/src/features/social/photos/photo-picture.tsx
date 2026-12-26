import type { ChatImage } from "@ie307/contracts";
import { Image } from "expo-image";
import { ImageOff } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { usePhoto } from "./use-photo";
import type { TimelineMessage } from "../chat/build-timeline";

const MAX_WIDTH = 230;
const MAX_HEIGHT = 300;
/** Below this a very long or very small photo would be hard to press. */
const MIN_SIDE = 96;

export function fitPhoto({ width, height }: ChatImage) {
  const scale = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
  return {
    width: Math.max(MIN_SIDE, Math.round(width * scale)),
    height: Math.max(MIN_SIDE, Math.round(height * scale)),
  };
}

type PhotoPictureProps = { message: TimelineMessage; image: ChatImage };

/** A photo in the chat. Its place is kept while it loads. */
export function PhotoPicture({ message, image }: PhotoPictureProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const { uri, isError } = usePhoto(message);
  const size = fitPhoto(image);

  return (
    <View
      style={size}
      className="items-center justify-center overflow-hidden rounded-[18px] border border-outline bg-muted"
    >
      {uri ? (
        <Image
          source={uri}
          autoplay={!reducedMotion}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          transition={reducedMotion || message.localUri ? 0 : 220}
          accessible={false}
        />
      ) : isError ? (
        <View className="items-center gap-1.5 px-3">
          <Icon as={ImageOff} size={22} className="text-muted-foreground" />
          <Text className="text-center text-xs font-bold text-muted-foreground">
            {t("social.chat.photo.loadFailed")}
          </Text>
        </View>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}
