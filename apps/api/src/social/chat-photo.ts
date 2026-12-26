import { type ChatImage, MAX_CHAT_IMAGE_SIDE } from "@ie307/contracts";
import { BadRequestException } from "@nestjs/common";

/** Moving pictures count every frame. */
const MAX_PIXELS = 50_000_000;
const MAX_ANIMATED_SIDE = 480;

/**
 * Draws an uploaded picture again as WebP: smaller, still moving if it was,
 * and without the place and camera that phones write into their photos.
 */
export async function toChatPhoto(
  upload: Buffer,
): Promise<{ picture: Buffer; image: ChatImage }> {
  const { default: sharp } = await import("sharp");
  try {
    const source = sharp(upload, {
      animated: true,
      limitInputPixels: MAX_PIXELS,
    });
    const { pages = 1 } = await source.metadata();
    const side = pages > 1 ? MAX_ANIMATED_SIDE : MAX_CHAT_IMAGE_SIDE;
    const { data, info } = await source
      .autoOrient()
      .resize({
        width: side,
        height: side,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 76, effort: pages > 1 ? 2 : 4 })
      .toBuffer({ resolveWithObject: true });
    return {
      picture: data,
      // The frames of a moving picture lie below each other.
      image: { width: info.width, height: info.pageHeight ?? info.height },
    };
  } catch {
    throw new BadRequestException("The photo could not be read");
  }
}
