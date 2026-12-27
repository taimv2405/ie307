export function deleteOldTakes() {}

export function deleteTake(uri: string) {
  URL.revokeObjectURL(uri);
}
