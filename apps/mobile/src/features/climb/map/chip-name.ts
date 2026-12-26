const MAX_LENGTH = 10;
const VIETNAMESE =
  /[ăâđêôơưạảãẹẻẽịỉĩọỏõụủũỳỵỷỹấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/i;

/** What someone is called, if the whole name is too long for the map. */
export function getChipName(name: string): string {
  const plain = name.split(" (")[0].trim();
  const words = plain.split(/\s+/);
  if (plain.length <= MAX_LENGTH || words.length === 1) return plain;
  // Vietnamese names end with the given name, others start with it.
  return VIETNAMESE.test(plain) ? words[words.length - 1] : words[0];
}
