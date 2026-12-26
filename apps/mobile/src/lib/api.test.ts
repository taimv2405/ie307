import type { API_URL } from "@/lib/api";

const mockConstants: { expoConfig: { hostUri?: string } } = { expoConfig: {} };
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: mockConstants,
}));

const before = process.env.EXPO_PUBLIC_API_URL;
afterEach(() => {
  process.env.EXPO_PUBLIC_API_URL = before;
});

function getApiUrl(configured: string, hostUri?: string) {
  process.env.EXPO_PUBLIC_API_URL = configured;
  mockConstants.expoConfig = { hostUri };
  let url = "";
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    url = (require("@/lib/api") as { API_URL: typeof API_URL }).API_URL;
  });
  return url;
}

it("reaches the computer that serves the app instead of the phone", () => {
  const host = "192.168.1.20:8081";
  expect(getApiUrl("http://localhost:3000/", host)).toBe(
    "http://192.168.1.20:3000",
  );
  expect(getApiUrl("", host)).toBe("http://192.168.1.20:3000");
});

it("keeps the address of a server elsewhere", () => {
  const url = "https://api.example.com";
  expect(getApiUrl(url, "192.168.1.20:8081")).toBe(url);
  expect(getApiUrl(url)).toBe(url);
});
