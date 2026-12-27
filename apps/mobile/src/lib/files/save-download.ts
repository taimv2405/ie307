import { File, Paths } from "expo-file-system";

const EXTENSIONS: Record<string, string> = {
  "audio/mp4": "m4a",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "image/webp": "webp",
};

/** Keeps a downloaded recording or photo and returns its address. */
export async function saveDownload(
  name: string,
  response: Response,
): Promise<string> {
  const type = response.headers.get("content-type")?.split(";")[0] ?? "";
  const extension = EXTENSIONS[type];
  const file = new File(Paths.cache, extension ? `${name}.${extension}` : name);
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  return file.uri;
}
