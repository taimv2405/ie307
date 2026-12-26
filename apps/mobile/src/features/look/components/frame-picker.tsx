import {
  AVATAR_FRAMES,
  type AvatarFrameId,
  type ProfileLook,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";

import { UserAvatar } from "@/components/user-avatar";

import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChoiceTile } from "./choice-tile";

const COLUMNS = 3;
const CHOICES: readonly (AvatarFrameId | null)[] = [null, ...AVATAR_FRAMES];

type FramePickerProps = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook;
  onChange: (frame: AvatarFrameId | null) => void;
};

/** Every frame, tried on the learner's own avatar. */
export function FramePicker({
  name,
  avatarUrl,
  look,
  onChange,
}: FramePickerProps) {
  const { t } = useTranslation();
  const tileWidth = useTileWidth(COLUMNS);

  return (
    <FlatList
      data={CHOICES}
      keyExtractor={(frame) => frame ?? "none"}
      extraData={look}
      numColumns={COLUMNS}
      initialNumToRender={12}
      showsVerticalScrollIndicator={false}
      columnWrapperStyle={{ gap: TILE_GAP, paddingHorizontal: 16 }}
      contentContainerStyle={{ gap: TILE_GAP, paddingBottom: 28 }}
      renderItem={({ item }) => (
        <ChoiceTile
          label={item ? t(`look.frames.${item}`) : t("look.none")}
          selected={look.frame === item}
          width={tileWidth}
          testID={`look-frame-${item ?? "none"}`}
          onPress={() => onChange(item)}
        >
          <UserAvatar
            name={name}
            avatarUrl={avatarUrl}
            look={{ ...look, frame: item }}
            size={Math.round(tileWidth * 0.58)}
          />
        </ChoiceTile>
      )}
    />
  );
}
