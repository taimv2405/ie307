export function toShortName(name: string): string {
  return name.replace(/\s*[(（].*?[)）]/g, "").trim() || name;
}
