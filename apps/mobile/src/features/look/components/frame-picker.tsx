import {
  AVATAR_FRAMES,
  type AvatarFrameId,
  getFloorWith,
  type ProfileLook,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";

import { UserAvatar } from "@/components/user-avatar";

import { useClimbLocks } from "../use-climb-locks";
import { TILE_GAP, useTileWidth } from "../use-tile-width";
import { ChoiceTile } from "./choice-tile";

const COLUMNS = 3;
const isWon = (frame: AvatarFrameId) => getFloorWith("frame", frame) !== null;
/** Frames that took weeks of climbing come first. */
const FRAMES = [
  ...AVATAR_FRAMES.filter(isWon),
  ...AVATAR_FRAMES.filter((frame) => !isWon(frame)),
];

type FramePickerProps = {
  name: string;
  avatarUrl: string | null;
  look: ProfileLook;
  onChange: (frame: AvatarFrameId | null) => void;
};

/** Every frame that the learner may know of, tried on their own avatar. */
export function FramePicker({
  name,
  avatarUrl,
  look,
  onChange,
}: FramePickerProps) {
  const { t } = useTranslation();
  const locks = useClimbLocks();
  const tileWidth = useTileWidth(COLUMNS);
  const choices = [
    null,
    ...FRAMES.filter(
      (frame) => frame === look.frame || locks.isShown("frame", frame),
    ),
  ];

  return (
    <FlatList
      data={choices}
      keyExtractor={(frame) => frame ?? "none"}
      extraData={[look, locks]}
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
          {...locks.getTile(
            "frame",
            item ?? "",
            item ? t(`look.frames.${item}`) : "",
            () => onChange(item),
          )}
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
