import { useMatchFiltersStore } from "@/lib/social/match-filters";

import { useAuthStore } from "./index";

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

it("keeps what each account saved to itself", () => {
  const change = (level: "N1" | "N5") =>
    useMatchFiltersStore.getState().actions.change({ levels: [level] });
  const getLevels = () => useMatchFiltersStore.getState().levels;

  // Saved before anyone could have a second account.
  change("N5");
  signIn("chi");
  expect(getLevels()).toEqual(["N5"]);

  signIn("dung");
  expect(getLevels()).toEqual([]);
  change("N1");

  actions.switchAccount("chi");
  expect(getLevels()).toEqual(["N5"]);
  actions.switchAccount("dung");
  expect(getLevels()).toEqual(["N1"]);
});
