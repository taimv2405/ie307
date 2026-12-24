import { CITIES } from "@ie307/contracts";

import {
  findNearestCity,
  getCityDistanceKm,
  getCityName,
  searchCities,
} from "./cities";

describe("getCityName", () => {
  it("follows the app language", () => {
    expect(getCityName("hochiminh", "vi").full).toBe(
      "TP. Hồ Chí Minh, Việt Nam",
    );
    expect(getCityName("hochiminh", "en").full).toBe(
      "Ho Chi Minh City, Vietnam",
    );
  });

  it("does not repeat a city that is its own country", () => {
    expect(getCityName("singapore", "vi").full).toBe("Singapore");
  });
});

describe("getCityDistanceKm", () => {
  it("measures between cities, in both directions", () => {
    // About 3670 km by air.
    expect(getCityDistanceKm("hanoi", "tokyo")).toBeGreaterThan(3600);
    expect(getCityDistanceKm("hanoi", "tokyo")).toBeLessThan(3750);
    expect(getCityDistanceKm("tokyo", "hanoi")).toBe(
      getCityDistanceKm("hanoi", "tokyo"),
    );
    expect(getCityDistanceKm("hue", "hue")).toBe(0);
  });
});

describe("findNearestCity", () => {
  it("finds the city around a position", () => {
    // Quận 7 and Shibuya
    expect(findNearestCity({ lat: 10.73, lon: 106.72 })).toBe("hochiminh");
    expect(findNearestCity({ lat: 35.66, lon: 139.7 })).toBe("tokyo");
  });

  it("knows how far a big city reaches", () => {
    // The university area of Thủ Đức, then the centres next to the city.
    expect(findNearestCity({ lat: 10.87, lon: 106.8 })).toBe("hochiminh");
    expect(findNearestCity({ lat: 10.95, lon: 106.82 })).toBe("bienhoa");
    expect(findNearestCity({ lat: 10.98, lon: 106.65 })).toBe("thudaumot");
  });

  it("names no city from the middle of the ocean", () => {
    expect(findNearestCity({ lat: 0, lon: -150 })).toBeNull();
  });
});

describe("searchCities", () => {
  it("ignores accents and looks at countries too", () => {
    expect(searchCities("da nang").map(({ id }) => id)).toEqual(["danang"]);
    expect(searchCities("nhat ban").length).toBeGreaterThan(20);
    expect(searchCities("  ")).toHaveLength(CITIES.length);
    expect(searchCities("atlantis")).toHaveLength(0);
  });
});
