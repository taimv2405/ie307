import type { Drawing } from "@ie307/contracts";
import { Dices } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";

import { DrawingArt } from "@/components/look/drawing-art";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import type { AuthUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

import { toFirstLook } from "./to-first-look";

type AvatarStepProps = {
  user: AuthUser;
  pictures: readonly Drawing[];
  /** Null keeps the photo from Google, or the initials. */
  value: Drawing | null;
  onPick: (drawing: Drawing | null) => void;
  onShuffle: () => void;
};

export function AvatarStep({
  user,
  pictures,
  value,
  onPick,
  onShuffle,
}: AvatarStepProps) {
  const { t } = useTranslation();
  const { name, avatarUrl } = user;

  return (
    <View className="items-center gap-5">
      <UserAvatar
        name={name}
        avatarUrl={avatarUrl}
        look={value && toFirstLook(value)}
        size={120}
      />
      <View
        role="radiogroup"
        className="max-w-[340px] flex-row flex-wrap justify-center gap-2.5"
      >
        <PictureOption
          testID="setup-avatar-none"
          label={t(avatarUrl ? "setup.avatar.photo" : "setup.avatar.initials")}
          isPicked={value === null}
          onPress={() => onPick(null)}
        >
          <UserAvatar name={name} avatarUrl={avatarUrl} look={null} size={62} />
        </PictureOption>
        {pictures.map((drawing, index) => (
          <PictureOption
            key={drawing.seed}
            testID={`setup-avatar-${index}`}
            label={t("setup.avatar.option", { number: index + 1 })}
            isPicked={value?.seed === drawing.seed}
            onPress={() => onPick(drawing)}
          >
            <DrawingArt drawing={drawing} />
          </PictureOption>
        ))}
      </View>
      <Button
        testID="setup-avatar-shuffle"
        variant="secondary"
        onPress={onShuffle}
      >
        <Icon as={Dices} size={18} />
        <Text>{t("setup.avatar.more")}</Text>
      </Button>
    </View>
  );
}

type PictureOptionProps = {
  testID: string;
  label: string;
  isPicked: boolean;
  onPress: () => void;
  children: ReactNode;
};

function PictureOption({
  testID,
  label,
  isPicked,
  onPress,
  children,
}: PictureOptionProps) {
  return (
    <Pressable
      role="radio"
      testID={testID}
      aria-label={label}
      aria-checked={isPicked}
      onPress={onPress}
      className={cn(
        "h-[72px] w-[72px] rounded-full border-[3px] p-0.5 active:opacity-75",
        isPicked ? "border-primary" : "border-transparent",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <View className="flex-1 overflow-hidden rounded-full bg-primary-container">
        {children}
      </View>
    </Pressable>
  );
}
