import { CITIES, type CityId, type CityStamp } from "@ie307/contracts";

import { groupCities } from "./group-cities";

const toStamp = (city: CityId): CityStamp => ({
  city,
  stampedAt: "2026-12-26T09:00:00.000Z",
  partner: null,
});

describe("groupCities", () => {
  it("has a place for every city, once", () => {
    const cities = groupCities([toStamp("osaka")]).flatMap(
      (page) => page.cities,
    );
    expect([...cities].sort()).toEqual(CITIES.map(({ id }) => id).sort());
  });

  it("opens Japan and Vietnam in an empty book", () => {
    const pages = groupCities([]);
    expect(pages.slice(0, 2).map((page) => page.country)).toEqual(["JP", "VN"]);
    expect(pages.filter((page) => page.isOpen)).toHaveLength(2);
  });

  it("puts what the learner has first", () => {
    const [first, second, third] = groupCities([
      toStamp("paris"),
      toStamp("kyoto"),
      toStamp("osaka"),
    ]);
    expect(first).toMatchObject({ country: "JP", owned: 2, isOpen: true });
    expect([...first.cities.slice(0, 2)].sort()).toEqual(["kyoto", "osaka"]);
    expect(second).toMatchObject({ country: "FR", owned: 1, isOpen: true });
    expect(third).toMatchObject({ country: "VN", owned: 0 });
  });
});
