import { z } from "zod";

import { useFocusStore } from "@/lib/focus/focus-store";
import { createPersistedStore } from "@/lib/persisted-store";
import { useMatchFiltersStore } from "@/lib/social/match-filters";

import { useAuthStore } from "./index";
import { forgetSavedData } from "./per-account";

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

it("restores each account's active focus session and journal independently", () => {
  const focus = useFocusStore.getState().actions;
  function study(id: string) {
    focus.start({ level: "N5" });
    focus.recordWordAnswer("N5", id, false);
    focus.finish();
    focus.save(false);
    focus.start({ level: "N4" });
    focus.recordWordAnswer("N4", id, true);
    focus.setNote(id);
    const { active, journal } = useFocusStore.getState();
    expect(journal).toHaveLength(1);
    return { active, journal };
  }

  signIn("mai");
  const mai = study("mai");
  signIn("linh");
  expect(useFocusStore.getState()).toMatchObject({ active: null, journal: [] });
  const linh = study("linh");

  actions.switchAccount("mai");
  expect(useFocusStore.getState()).toMatchObject(mai);
  actions.switchAccount("linh");
  expect(useFocusStore.getState()).toMatchObject(linh);
});

it("forgets what a screen saved that was not opened since the app started", () => {
  const openStore = (name: string) =>
    createPersistedStore({
      name,
      version: 1,
      schema: z.object({ text: z.string() }),
      initialState: { text: "" },
      actions: () => ({}),
    });
  openStore("notOpened:1").setState({ text: "mine" });
  openStore("notOpened:11").setState({ text: "theirs" });
  expect(openStore("notOpened:1").getState().text).toBe("mine");

  forgetSavedData("1");
  expect(openStore("notOpened:1").getState().text).toBe("");
  expect(openStore("notOpened:11").getState().text).toBe("theirs");
});
