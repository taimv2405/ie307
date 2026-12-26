import { ApiError } from "@/lib/api";
import { useMatchFiltersStore } from "@/lib/social/match-filters";

import { authorizedRequest } from "./authorized-request";
import { deleteAccount } from "./delete-account";
import { useAuthStore } from "./index";

jest.mock("./authorized-request", () => ({ authorizedRequest: jest.fn() }));

const request = jest.mocked(authorizedRequest);
const { actions } = useAuthStore.getState();

function signIn(id: string) {
  actions.setSession({
    user: {
      id,
      email: `${id}@example.com`,
      name: id,
      role: "learner",
      provider: "email",
      avatarUrl: null,
      bio: null,
      jlptLevel: "N5",
      city: null,
      look: null,
      interests: [],
      hideCity: false,
      hideOnline: false,
      hasPassword: true,
      needsSetup: false,
    },
    accessToken: "access",
    refreshToken: "refresh",
    accessTokenExpiresAt: 0,
    refreshTokenExpiresAt: 0,
    sessionMode: "api",
  });
}

const getListed = () =>
  useAuthStore.getState().otherAccounts.map(({ user }) => user.id);

it("keeps the account when the server refuses", async () => {
  signIn("chi");
  request.mockRejectedValueOnce(new ApiError(403, "wrong password"));
  await expect(deleteAccount("nope")).rejects.toThrow("wrong password");
  expect(useAuthStore.getState().user?.id).toBe("chi");
});

it("removes the account and its data from this device, and no other", async () => {
  signIn("chi");
  useMatchFiltersStore.getState().actions.change({ levels: ["N1"] });
  signIn("dung");
  useMatchFiltersStore.getState().actions.change({ levels: ["N4"] });

  request.mockResolvedValueOnce({ ok: true });
  await deleteAccount("secret-1");
  expect(request).toHaveBeenLastCalledWith(
    "/account/delete",
    expect.anything(),
    expect.objectContaining({ body: JSON.stringify({ password: "secret-1" }) }),
  );
  expect(useAuthStore.getState().user).toBeNull();
  expect(getListed()).toEqual(["chi"]);

  signIn("giang");
  expect(useMatchFiltersStore.getState().levels).toEqual([]);
  signIn("dung");
  expect(useMatchFiltersStore.getState().levels).toEqual([]);
  actions.switchAccount("chi");
  expect(useMatchFiltersStore.getState().levels).toEqual(["N1"]);
});
