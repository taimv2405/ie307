import {
  authorizedFetch,
  refreshAuthSession,
  resetPasswordWithCode,
} from "./auth-api";
import { type AuthSessionInput, useAuthStore } from "./index";

const USER = {
  id: "1",
  email: "a@example.com",
  name: "A",
  role: "learner",
  provider: "email",
  avatarUrl: null,
} as const;

function session(token: string): AuthSessionInput {
  return {
    user: USER,
    accessToken: `access-${token}`,
    refreshToken: `refresh-${token}`,
    accessTokenExpiresAt: Date.now() + 900_000,
    refreshTokenExpiresAt: Date.now() + 9_000_000,
    sessionMode: "api",
  };
}

const { setSession, signOut } = useAuthStore.getState().actions;
const fetchMock = jest.spyOn(globalThis, "fetch");

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = "http://api.test";
  fetchMock.mockReset();
  setSession(session("old"));
});

it("stays signed in when the server fails for a moment", async () => {
  fetchMock.mockResolvedValue(new Response("{}", { status: 503 }));
  await expect(refreshAuthSession()).rejects.toThrow();
  expect(useAuthStore.getState().refreshToken).toBe("refresh-old");
});

it("signs out when the server refuses the token", async () => {
  fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
  await expect(authorizedFetch("/today/phrases")).rejects.toThrow();
  expect(useAuthStore.getState().user).toBeNull();
});

it("stays signed out when a refresh answers after signing out", async () => {
  fetchMock.mockImplementation(async () => {
    signOut();
    return new Response(JSON.stringify(session("new")), { status: 200 });
  });
  await expect(refreshAuthSession()).rejects.toThrow();
  expect(useAuthStore.getState().user).toBeNull();
});

it("keeps the session alive after resetting its own password", async () => {
  fetchMock
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true })))
    .mockResolvedValueOnce(new Response(JSON.stringify(session("new"))));
  await resetPasswordWithCode({
    email: USER.email,
    code: "123456",
    newPassword: "secret456",
  });
  expect(useAuthStore.getState().refreshToken).toBe("refresh-new");
});
