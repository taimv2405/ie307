import { MAX_CHAT_IMAGE_BYTES, MAX_CHAT_IMAGE_SIDE } from "@ie307/contracts";
import type { ImagePickerAsset } from "expo-image-picker";

import type { PickedPhoto, PickedPhotos, PhotoSource } from "./picked-photo";

/** These can move, and drawing them again here would stop them. */
const KEPT_AS_THEY_ARE = ["image/gif", "image/webp"];

export async function pickPhotos(
  source: PhotoSource,
  limit: number,
): Promise<PickedPhotos> {
  // Loaded on demand: importing these throws in an app that was built before
  // they were added.
  const [picker, manipulator] = await Promise.all([
    import("expo-image-picker"),
    import("expo-image-manipulator"),
  ]);

  async function prepare(asset: ImagePickerAsset): Promise<PickedPhoto | null> {
    const { uri, width, height, mimeType, fileSize } = asset;
    if (mimeType && KEPT_AS_THEY_ARE.includes(mimeType)) {
      const fits = fileSize === undefined || fileSize <= MAX_CHAT_IMAGE_BYTES;
      return fits ? { uri, width, height } : null;
    }
    try {
      const context = manipulator.ImageManipulator.manipulate(uri);
      if (Math.max(width, height) > MAX_CHAT_IMAGE_SIDE) {
        context.resize(
          width > height
            ? { width: MAX_CHAT_IMAGE_SIDE }
            : { height: MAX_CHAT_IMAGE_SIDE },
        );
      }
      const image = await context.renderAsync();
      return await image.saveAsync({
        compress: 0.85,
        format: manipulator.SaveFormat.JPEG,
      });
    } catch {
      return null;
    }
  }

  if (source === "camera") {
    const { granted } = await picker.requestCameraPermissionsAsync();
    if (!granted) return { photos: [], problem: "denied" };
  }
  const { assets } = await (source === "camera"
    ? picker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 })
    : picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
        allowsMultipleSelection: limit > 1,
        selectionLimit: limit,
        orderedSelection: true,
      }));

  const prepared: (PickedPhoto | null)[] = [];
  // One by one: a phone photo takes a lot of memory while it is resized.
  for (const asset of (assets ?? []).slice(0, limit)) {
    prepared.push(await prepare(asset));
  }
  const photos = prepared.filter((photo) => photo !== null);
  return {
    photos,
    problem: photos.length < prepared.length ? "unreadable" : null,
  };
}
