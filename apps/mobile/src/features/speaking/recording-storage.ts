import { Directory, File, Paths } from "expo-file-system";

const MAX_BYTES = 10 * 1024 * 1024;

function directory(phraseId: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(phraseId)) {
    throw new Error("Invalid phrase ID");
  }
  return new Directory(Paths.document, "speaking-recordings", phraseId);
}

export function getSavedRecording(phraseId: string): string | null {
  const file = new File(directory(phraseId), "recording.m4a");
  return file.exists && file.size > 0 ? file.uri : null;
}

export function saveRecording(phraseId: string, uri: string): string {
  const source = new File(uri);
  if (
    !source.exists ||
    source.size <= 0 ||
    source.size > MAX_BYTES ||
    !source.name.toLowerCase().endsWith(".m4a")
  ) {
    throw new Error("Invalid recording");
  }
  const folder = directory(phraseId);
  folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, "recording.m4a");
  if (target.exists) throw new Error("Delete the saved recording first");
  const temporary = new File(folder, "pending.m4a");
  if (temporary.exists) temporary.delete();
  try {
    source.copySync(temporary);
    if (temporary.size !== source.size) throw new Error("Incomplete copy");
    temporary.moveSync(target);
    return target.uri;
  } finally {
    if (temporary.exists && temporary.uri !== target.uri) temporary.delete();
  }
}

export function deleteSavedRecording(phraseId: string): void {
  const folder = directory(phraseId);
  for (const name of ["recording.m4a", "pending.m4a"]) {
    const file = new File(folder, name);
    if (file.exists) file.delete();
  }
}
