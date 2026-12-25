import type { ProfileLook } from "@ie307/contracts";
import { ImagePlus, Pencil } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { UserAvatar } from "@/components/user-avatar";

import { DrawingArt } from "./drawing-art";

const COVER_HEIGHT = 112;
const AVATAR_SIZE = 96;
/** Keeps ears and crowns off the top edge. */
const AVATAR_TOP = 52;
const HALO = 4;

/** The parts of the look studio. */
export type LookTab = "avatar" | "frame" | "cover";

type ProfileBannerProps = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook | null;
  isOnline?: boolean;
  /** Makes the picture and the cover buttons, on one's own profile. */
  onEdit?: (tab: LookTab) => void;
};

/** Someone's cover with their avatar and moving frame in front of it. */
export function ProfileBanner({
  name,
  avatarUrl,
  look,
  isOnline = false,
  onEdit,
}: ProfileBannerProps) {
  const { t } = useTranslation();
  const avatar = (
    <UserAvatar
      animated
      name={name}
      avatarUrl={avatarUrl}
      look={look}
      size={AVATAR_SIZE}
    />
  );

  return (
    <View className="w-full items-center">
      <View
        className="absolute inset-x-0 top-0 overflow-hidden rounded-3xl bg-primary-container"
        style={{ height: COVER_HEIGHT }}
      >
        {look?.cover && <DrawingArt drawing={look.cover} />}
        {onEdit && (
          <Pressable
            role="button"
            testID="my-profile-cover-art"
            aria-label={t("social.profile.mine.editCover")}
            onPress={() => onEdit("cover")}
            className="absolute inset-0 items-end p-2.5 active:opacity-75"
          >
            <View className="h-8 w-8 items-center justify-center rounded-full bg-card">
              <Icon as={ImagePlus} size={16} />
            </View>
          </Pressable>
        )}
      </View>
      <View style={{ marginTop: AVATAR_TOP }}>
        <View
          className="absolute rounded-full bg-card"
          style={{ top: -HALO, right: -HALO, bottom: -HALO, left: -HALO }}
        />
        {onEdit ? (
          <Pressable
            role="button"
            testID="my-profile-picture"
            aria-label={t("social.profile.mine.editAvatar")}
            onPress={() => onEdit("avatar")}
            className="active:opacity-80"
          >
            {avatar}
            <View className="absolute -bottom-0.5 -right-0.5 h-8 w-8 items-center justify-center rounded-full border-[3px] border-card bg-primary">
              <Icon as={Pencil} size={13} className="text-primary-foreground" />
            </View>
          </Pressable>
        ) : (
          avatar
        )}
        {isOnline && !onEdit && (
          <View className="absolute bottom-0.5 right-0.5 h-5 w-5 rounded-full border-[3px] border-card bg-success" />
        )}
      </View>
    </View>
  );
}
