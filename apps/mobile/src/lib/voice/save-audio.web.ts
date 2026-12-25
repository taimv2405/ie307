/** Keeps a downloaded recording for the player and returns its address. */
export async function saveAudio(
  _messageId: number,
  response: Response,
): Promise<string> {
  return URL.createObjectURL(await response.blob());
}
