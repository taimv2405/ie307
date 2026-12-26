import type { PickedPhoto } from "./picked-photo";

export type PhotoCameraProps = {
  onTake: (photo: PickedPhoto) => void;
  onClose: () => void;
};

/** Phones bring their own camera app, which `pickPhotos` opens. */
export const hasPhotoCamera = () => false;

export function PhotoCamera(_props: PhotoCameraProps) {
  return null;
}
