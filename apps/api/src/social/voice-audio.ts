/** What a recording really is, whatever the upload says. */
export function detectAudioType(audio: Buffer): string | null {
  if (audio.length < 12) return null;
  if (audio.toString("ascii", 4, 8) === "ftyp") return "audio/mp4";
  if (audio.readUInt32BE(0) === 0x1a45dfa3) return "audio/webm";
  if (audio.toString("ascii", 0, 4) === "OggS") return "audio/ogg";
  return null;
}
