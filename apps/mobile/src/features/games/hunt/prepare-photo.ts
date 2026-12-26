const MAX_WIDTH = 960;

/** Makes a photo small enough to send within a moment. */
export async function preparePhoto(uri: string): Promise<string> {
  // Loaded on demand, like in pick-photo.
  const { ImageManipulator, SaveFormat } =
    await import("expo-image-manipulator");
  const image = await ImageManipulator.manipulate(uri)
    .resize({ width: MAX_WIDTH })
    .renderAsync();
  const saved = await image.saveAsync({
    compress: 0.7,
    format: SaveFormat.JPEG,
  });
  return saved.uri;
}
