import { File } from "expo-file-system";

/** Something on this device, ready to go into a form that is sent. */
export function readForUpload(uri: string): Promise<Blob> {
  const file = new File(uri);
  if (!file.exists || file.size === 0) {
    return Promise.reject(new Error("The file is missing or empty"));
  }
  return Promise.resolve(file);
}
