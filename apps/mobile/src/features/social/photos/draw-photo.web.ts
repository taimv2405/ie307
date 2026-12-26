import { MAX_CHAT_IMAGE_SIDE } from "@ie307/contracts";

import type { PickedPhoto } from "./picked-photo";

/** Makes a JPEG that is small enough to send. */
export async function drawPhoto(
  source: CanvasImageSource,
  size: { width: number; height: number },
): Promise<PickedPhoto | null> {
  const longest = Math.max(size.width, size.height);
  const scale = Math.min(1, MAX_CHAT_IMAGE_SIDE / longest);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(size.width * scale));
  canvas.height = Math.max(1, Math.round(size.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency and would turn it black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) return null;
  const { width, height } = canvas;
  return { uri: URL.createObjectURL(blob), width, height };
}
