import { createTextMatcher } from "./search-text";

function find(query: string, texts: string[]) {
  return texts.filter(createTextMatcher(query));
}

it("finds Vietnamese that is typed without accents", () => {
  expect(find("nhat", ["NHẬT", "nhất", "nguyệt"])).toEqual(["NHẬT", "nhất"]);
  expect(find("di bo", ["đi bộ", "đi học"])).toEqual(["đi bộ"]);
});

it("keeps to the accents that are typed", () => {
  expect(find("nhật", ["NHẬT", "nhất"])).toEqual(["NHẬT"]);
  // Some keyboards send the accents as characters of their own.
  expect(find("nhật".normalize("NFD"), ["Nhật", "nhất"])).toEqual(["Nhật"]);
});

it("tells kana with and without marks apart", () => {
  expect(find("か", ["かさ", "がくせい"])).toEqual(["かさ"]);
  expect(find("が", ["かさ", "がくせい"])).toEqual(["がくせい"]);
  expect(find("は", ["はな", "ばら", "ぱん"])).toEqual(["はな"]);
});

it("finds everything without a query", () => {
  expect(find("  ", ["Nhật", ""])).toEqual(["Nhật", ""]);
});
