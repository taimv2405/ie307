import { File, Paths } from "expo-file-system";

const TAKE = /^karuta-.*\.wav$/;

export function deleteTake(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    return;
  }
}

export function deleteOldTakes() {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && TAKE.test(entry.name)) entry.delete();
    }
  } catch {
    return;
  }
}
