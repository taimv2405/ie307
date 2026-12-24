export const vietnameseLetter = /[ăâđêôơư\u1EA0-\u1EF9]/iu;
export const otherThanLatin = /[^\P{L}\p{Script=Latin}]/u;

export function cleanText(text: string, maxLength: number) {
  const trimmed = text.replace(/\s+/g, " ").trim();
  return trimmed.length <= maxLength ? trimmed : "";
}
