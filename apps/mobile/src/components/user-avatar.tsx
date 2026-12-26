import type { ProfileLook } from "@ie307/contracts";
import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

import { AvatarFrame } from "@/components/look/avatar-frame";
import { DrawingArt } from "@/components/look/drawing-art";
import { Text } from "@/components/ui/text";

type UserAvatarProps = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook | null;
  size: number;
  /** Lets the frame move. Keep it off in lists. */
  animated?: boolean;
};

function getInitials(name: string) {
  // "Sora Takahashi (ソラ)" is S and T; the reading in brackets is not a name.
  const words = name
    .replace(/[(（].*?[)）]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/** The usual text size only fits a medium circle. */
function getInitialsSize(size: number) {
  if (size > 60) return { fontSize: size * 0.24, lineHeight: size * 0.34 };
  return size < 34 && { fontSize: size * 0.4, lineHeight: size * 0.56 };
}

/** The picture this person shows, with their frame around it. */
export function UserAvatar({
  name,
  avatarUrl,
  look,
  size,
  animated = false,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const drawing = look?.picture === "drawing" ? look.drawing : null;
  const initials = (
    <View className="flex-1 items-center justify-center bg-primary">
      <Text
        className="font-extrabold text-primary-foreground"
        style={getInitialsSize(size)}
        maxFontSizeMultiplier={1.2}
      >
        {getInitials(name)}
      </Text>
    </View>
  );

  return (
    <View style={{ width: size, height: size }}>
      <View className="flex-1 overflow-hidden rounded-full bg-primary-container">
        {drawing ? (
          <DrawingArt drawing={drawing} fallback={initials} />
        ) : avatarUrl && avatarUrl !== failedUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={{ width: size, height: size }}
            contentFit="cover"
            accessible={false}
            onError={() => setFailedUrl(avatarUrl)}
          />
        ) : (
          initials
        )}
      </View>
      {look?.frame && (
        <AvatarFrame frame={look.frame} avatarSize={size} animated={animated} />
      )}
    </View>
  );
}
