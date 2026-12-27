import { File } from "expo-file-system";

export function deleteTake(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    return;
  }
}
