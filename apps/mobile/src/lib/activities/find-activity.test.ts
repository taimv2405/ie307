import { findActivity } from "./find-activity";

describe("findActivity", () => {
  it.each([
    ["tối nay đi nhậu với bạn", "drinks"],
    ["Đi CÀ PHÊ", "coffee"],
    ["ra rạp xem phim với bạn bè", "movie"],
    ["đi ăn lẩu", "eatOut"],
    ["Drinks with friends tonight", "drinks"],
    ["Drinks? no, group work", "teamwork"],
  ])("maps %p to %p", (text, expected) => {
    expect(findActivity(text)).toBe(expected);
  });

  it("matches whole words only", () => {
    expect(findActivity("barbecue")).toBeNull();
  });

  it("returns null when nothing fits", () => {
    expect(findActivity("cắt tóc")).toBeNull();
    expect(findActivity("đi làm tóc")).toBeNull();
    expect(findActivity("hát karaoke với bạn bè")).toBeNull();
    expect(findActivity("   ")).toBeNull();
  });
});
