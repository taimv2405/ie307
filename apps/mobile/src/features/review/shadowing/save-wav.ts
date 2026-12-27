import { File, Paths } from "expo-file-system";

export async function saveWav(name: string, wav: Uint8Array): Promise<string> {
  const file = new File(Paths.cache, `${name}.wav`);
  file.create({ overwrite: true });
  await file.write(wav);
  return file.uri;
}
