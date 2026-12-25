import { File, Paths } from "expo-file-system";

export async function saveCallAudio(
  name: string,
  response: Response,
): Promise<string> {
  const isWav = response.headers.get("content-type")?.startsWith("audio/wav");
  const file = new File(Paths.cache, `${name}.${isWav ? "wav" : "m4a"}`);
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  return file.uri;
}

export function deleteAudio(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    return;
  }
}

export function getAudioSize(uri: string): number {
  const file = new File(uri);
  return file.exists ? file.size : 0;
}
