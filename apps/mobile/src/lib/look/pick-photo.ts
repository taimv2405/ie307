const PHOTO_SIZE = 256;

/** A square photo as a data URL, or null when nothing was picked. */
export async function pickPhoto(): Promise<string | null> {
  // Loaded on demand: importing these throws in an app that was built before
  // they were added.
  const [{ launchImageLibraryAsync }, { ImageManipulator, SaveFormat }] =
    await Promise.all([
      import("expo-image-picker"),
      import("expo-image-manipulator"),
    ]);

  const picked = await launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  const photo = picked.assets?.[0];
  if (!photo) return null;

  const image = await ImageManipulator.manipulate(photo.uri)
    .resize({ width: PHOTO_SIZE, height: PHOTO_SIZE })
    .renderAsync();
  const { base64 } = await image.saveAsync({
    base64: true,
    compress: 0.82,
    format: SaveFormat.JPEG,
  });
  if (!base64) throw new Error("The resized photo came back empty");
  return `data:image/jpeg;base64,${base64}`;
}
