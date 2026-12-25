export async function saveCallAudio(
  _name: string,
  response: Response,
): Promise<string> {
  return URL.createObjectURL(await response.blob());
}

export function deleteAudio(uri: string) {
  URL.revokeObjectURL(uri);
}

export function getAudioSize(): number {
  return 0;
}
