import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type UserAvatarProps = {
  name: string;
  avatarUrl: string | null;
  size: number;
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

export function UserAvatar({ name, avatarUrl, size }: UserAvatarProps) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: size, height: size }}
          contentFit="cover"
          accessible={false}
        />
      ) : (
        <Text
          className="font-extrabold text-primary-foreground"
          maxFontSizeMultiplier={1.2}
        >
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}
