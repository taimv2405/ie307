import { choosePictures } from "@/lib/files/choose-pictures.web";

const PHOTO_SIZE = 256;

/** A square photo as a data URL, or null when nothing was picked. */
export async function pickPhoto(): Promise<string | null> {
  const [file] = await choosePictures();
  if (!file) return null;

  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot resize photos");

  // JPEG has no transparency and would turn it black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);

  // Keeps the middle of the photo.
  const side = Math.min(image.width, image.height);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    PHOTO_SIZE,
    PHOTO_SIZE,
  );
  return canvas.toDataURL("image/jpeg", 0.82);
}
