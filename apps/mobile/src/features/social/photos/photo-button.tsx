import { Camera, ImagePlus, Images } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  type ViewInstance,
} from "react-native";

import { showErrorToast } from "@/components/toast";
import { Icon } from "@/components/ui/icon";

import { hasPhotoCamera, PhotoCamera } from "./photo-camera";
import { pickPhotos } from "./pick-photos";
import {
  PHOTO_SOURCES,
  type PhotoSource,
  type PickedPhoto,
} from "./picked-photo";
import { type Anchor, AnchoredPopover } from "../components/anchored-popover";
import { MENU_ROW_HEIGHT, PopoverMenu } from "../components/popover-menu";

const SOURCE_ICONS = { camera: Camera, library: Images };

type PhotoButtonProps = {
  /** How many more photos fit. */
  limit: number;
  onPick: (photos: PickedPhoto[]) => void;
};

export function PhotoButton({ limit, onPick }: PhotoButtonProps) {
  const { t } = useTranslation();
  const buttonRef = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  async function pick(source: PhotoSource) {
    setAnchor(null);
    if (source === "camera" && hasPhotoCamera()) {
      setIsCameraOpen(true);
      return;
    }
    setIsPreparing(true);
    try {
      const { photos, problem } = await pickPhotos(source, limit);
      if (problem) showErrorToast(t(`social.chat.photo.problems.${problem}`));
      if (photos.length > 0) onPick(photos);
    } catch {
      showErrorToast(t("social.chat.photo.problems.failed"));
    }
    setIsPreparing(false);
  }

  function press() {
    if (limit <= 0) {
      showErrorToast(t("social.chat.photo.problems.tooMany"));
      return;
    }
    Keyboard.dismiss();
    buttonRef.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  }

  return (
    <>
      <Pressable
        ref={buttonRef}
        role="button"
        testID="chat-photo-button"
        aria-label={t("social.chat.photo.add")}
        disabled={isPreparing}
        onPress={press}
        className="h-12 w-11 items-center justify-center active:opacity-60"
      >
        {isPreparing ? (
          <ActivityIndicator size="small" />
        ) : (
          <Icon as={ImagePlus} size={22} className="text-muted-foreground" />
        )}
      </Pressable>
      {anchor && (
        <AnchoredPopover
          anchor={anchor}
          align="end"
          width={220}
          height={PHOTO_SOURCES.length * MENU_ROW_HEIGHT + 2}
          onClose={() => setAnchor(null)}
        >
          <PopoverMenu
            items={PHOTO_SOURCES.map((source) => ({
              id: source,
              label: t(`social.chat.photo.${source}`),
              icon: SOURCE_ICONS[source],
              onPress: () => void pick(source),
            }))}
          />
        </AnchoredPopover>
      )}
      {isCameraOpen && (
        <PhotoCamera
          onTake={(photo) => {
            setIsCameraOpen(false);
            onPick([photo]);
          }}
          onClose={() => setIsCameraOpen(false)}
        />
      )}
    </>
  );
}
