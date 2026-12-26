/** Something on this device, ready to go into a form that is sent. */
export async function readForUpload(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  const blob = await response.blob();
  if (blob.size === 0) throw new Error("The file is empty");
  return blob;
}
