import i18n from "@/lib/i18n";

import {
  changePassword,
  loginAccount,
  requestPasswordReset,
  updateProfile,
} from "./auth-api";
import { authUserSchema, useAuthStore } from "./index";

const user = authUserSchema.parse({
  id: "1",
  email: "a@example.com",
  name: "A",
  role: "learner",
  provider: "email",
  avatarUrl: null,
});

const fetchMock = jest.spyOn(globalThis, "fetch");

beforeEach(() => {
  fetchMock.mockReset();
  useAuthStore.getState().actions.setSession({
    user,
    accessToken: "access",
    refreshToken: "refresh",
    accessTokenExpiresAt: Date.now() + 900_000,
    refreshTokenExpiresAt: Date.now() + 9_000_000,
    sessionMode: "api",
  });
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

it.each(["vi", "en"] as const)(
  "asks for the reset email in %s",
  async (language) => {
    await i18n.changeLanguage(language);
    fetchMock.mockResolvedValue(new Response("{}"));
    await requestPasswordReset(" A@example.com ");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      email: "a@example.com",
      language,
    });
  },
);
