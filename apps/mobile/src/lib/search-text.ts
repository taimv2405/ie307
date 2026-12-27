/** Lets "da nang" find "Đà Nẵng". */
export function toSearchText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

/**
 * Looks for a query in a text. Accents only count when they are typed: "nhat"
 * finds "Nhật" and "nhất", "nhật" only the first.
 */
export function createTextMatcher(query: string) {
  // Marks of kana are put back together, or か would find が.
  const toPlain = (text: string) => toSearchText(text).normalize("NFC");
  const toExact = (text: string) => text.toLowerCase().normalize("NFC");

  const wanted = toExact(query).trim();
  const normalize = toPlain(wanted) === wanted ? toPlain : toExact;
  return (text: string) => normalize(text).includes(wanted);
}
