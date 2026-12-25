import i18n from "@/lib/i18n";

import {
  authorizedFetch,
  changePassword,
  loginAccount,
  refreshAuthSession,
  resetPasswordWithCode,
  updateProfile,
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

describe.each(["vi", "en"] as const)("errors in %s", (language) => {
  const login = () => loginAccount({ email: "a@b.co", password: "secret1" });
  const refuse = (status: number, message: string) =>
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message }), { status }),
    );

  beforeEach(() => i18n.changeLanguage(language));

  it("are translated when the server refuses", async () => {
    refuse(401, "Invalid email or password");
    await expect(login()).rejects.toThrow(
      i18n.t("auth.errors.wrongCredentials"),
    );
    refuse(400, "Current password is incorrect");
    await expect(changePassword({ newPassword: "secret1" })).rejects.toThrow(
      i18n.t("auth.errors.wrongCurrentPassword"),
    );
  });

  it("stay readable when the message is unknown", async () => {
    jest.spyOn(console, "error").mockImplementationOnce(() => {});
    refuse(500, "Internal server error");
    await expect(login()).rejects.toThrow(i18n.t("auth.errors.unexpected"));
  });

  it("explain a name that is too long", async () => {
    refuse(400, "Name must be between 2 and 80 characters");
    await expect(updateProfile({ name: "L".repeat(81) })).rejects.toThrow(
      i18n.t("auth.errors.nameLength"),
    );
  });

  it("say so when there is no connection", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    await expect(login()).rejects.toThrow(i18n.t("auth.errors.offline"));
    await expect(updateProfile({ name: "Linh" })).rejects.toThrow(
      i18n.t("auth.errors.offline"),
    );
  });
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
