/** A webcam picture is small enough as it is. */
export function preparePhoto(uri: string): Promise<string> {
  return Promise.resolve(uri);
}
