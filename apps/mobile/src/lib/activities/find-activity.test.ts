import { findActivity } from "./find-activity";

describe("findActivity", () => {
  it.each([
    ["tối nay đi nhậu với bạn", "drinks"],
    ["Đi CÀ PHÊ", "coffee"],
    ["ra rạp xem phim với bạn bè", "movie"],
    ["đi ăn lẩu", "eatOut"],
    ["toi nay di nhau", "drinks"],
    ["đi ca phe", "coffee"],
    ["đi cà phe", "coffee"],
    ["ra siêu thi", "groceries"],
    ["di cho", "groceries"],
    ["ra tạp hoá", "groceries"],
    ["meeting friends", "hangout"],
    ["sang nhà hàng xóm rồi đi nhà hàng", "eatOut"],
    ["Drinks with friends tonight", "drinks"],
    ["Drinks? no, group work", "teamwork"],
  ])("maps %p to %p", (text, expected) => {
    expect(findActivity(text)).toBe(expected);
  });

  it.each([
    "sang nhà hàng xóm chơi",
    "sang nha hang xom choi",
    "đi họp lớp cấp 3",
    "đi họp phụ huynh",
    "quay phim tốt nghiệp",
    "running late for class",
    "studying for the bar exam",
  ])("is not fooled by a longer phrase in %p", (text) => {
    expect(findActivity(text)).toBeNull();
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

  it.each([
    "đi dạo với nhau",
    "đi với nhau",
    "mua bàn phím mới",
    "đi cho mèo ăn",
  ])("does not confuse the accents in %p", (text) => {
    expect(findActivity(text)).toBeNull();
  });
});
