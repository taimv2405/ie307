import { getNextDay, toDateKey } from "./dates";

describe("dates", () => {
  it("uses the local calendar day", () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("finds the next day across months and years", () => {
    expect(getNextDay("2026-12-31")).toBe("2027-01-01");
    expect(getNextDay("2028-02-28")).toBe("2028-02-29");
  });
});
