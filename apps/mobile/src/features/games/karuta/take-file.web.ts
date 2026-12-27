export function deleteTake(uri: string) {
  URL.revokeObjectURL(uri);
}
