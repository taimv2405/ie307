import { formatDate, formatTime } from "./format-date";

const date = new Date(2026, 11, 27, 9, 5);

it("reads like the built-in formats, in each language", () => {
  const day = { day: "2-digit", month: "2-digit" } as const;
  for (const language of ["vi", "en"] as const) {
    expect(formatDate(date, language, day)).toBe(
      date.toLocaleDateString(language, day),
    );
    expect(formatTime(date, language)).toBe(
      date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" }),
    );
  }
});

it("makes each format once", () => {
  const spy = jest.spyOn(Intl, "DateTimeFormat");
  const options = { weekday: "long" } as const;
  formatDate(date, "vi", options);
  formatDate(new Date(2026, 0, 1), "vi", { ...options });
  expect(spy).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});
