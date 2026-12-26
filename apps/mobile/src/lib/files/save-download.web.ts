/** Keeps a downloaded recording or photo and returns its address. */
export async function saveDownload(
  _name: string,
  response: Response,
): Promise<string> {
  return URL.createObjectURL(await response.blob());
}
