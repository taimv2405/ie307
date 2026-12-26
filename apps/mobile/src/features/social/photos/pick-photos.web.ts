import { MAX_CHAT_IMAGE_BYTES } from "@ie307/contracts";

import { choosePictures } from "@/lib/files/choose-pictures.web";

import { drawPhoto } from "./draw-photo.web";
import type { PickedPhoto, PickedPhotos, PhotoSource } from "./picked-photo";

/** These can move, and drawing them again here would stop them. */
const KEPT_AS_THEY_ARE = ["image/gif", "image/webp"];

async function prepare(file: File): Promise<PickedPhoto | null> {
  try {
    const picture = await createImageBitmap(file);
    if (KEPT_AS_THEY_ARE.includes(file.type)) {
      if (file.size > MAX_CHAT_IMAGE_BYTES) return null;
      const { width, height } = picture;
      return { uri: URL.createObjectURL(file), width, height };
    }

    return await drawPhoto(picture, picture);
  } catch {
    // Not a picture, or a format this browser does not know, such as HEIC.
    return null;
  }
}

export async function pickPhotos(
  source: PhotoSource,
  limit: number,
): Promise<PickedPhotos> {
  const files = await choosePictures({
    multiple: limit > 1,
    fromCamera: source === "camera",
  });
  const prepared = await Promise.all(files.slice(0, limit).map(prepare));
  const photos = prepared.filter((photo) => photo !== null);
  return {
    photos,
    problem: photos.length < prepared.length ? "unreadable" : null,
  };
}
