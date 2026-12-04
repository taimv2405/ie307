import { Directory, File, Paths } from "expo-file-system";

const photosDir = () => new Directory(Paths.document, "photos");

export async function savePhoto(sourceUri: string): Promise<string> {
  const dir = photosDir();
  dir.create({ intermediates: true, idempotent: true });
  const source = new File(sourceUri);
  const target = new File(
    dir,
    `photo-${Date.now()}${source.extension || ".jpg"}`,
  );
  await source.copy(target);
  for (const item of dir.list()) {
    if (item instanceof File && item.uri !== target.uri) item.delete();
  }
  return target.uri;
}
