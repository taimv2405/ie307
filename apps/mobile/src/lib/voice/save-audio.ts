import { File, Paths } from "expo-file-system";

const EXTENSIONS: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
};

/** Keeps a downloaded recording for the player and returns its address. */
export async function saveAudio(
  messageId: number,
  response: Response,
): Promise<string> {
  const type = response.headers.get("content-type")?.split(";")[0] ?? "";
  const file = new File(
    Paths.cache,
    `voice-${messageId}.${EXTENSIONS[type] ?? "m4a"}`,
  );
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  return file.uri;
}
