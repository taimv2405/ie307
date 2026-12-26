import { act, renderHook } from "@testing-library/react-native";

import { logoutAccount, refreshAuthSession } from "./auth-api";
import {
  type AuthSessionInput,
  chooseAccount,
  enterApp,
  needsPassword,
  type SavedAccount,
  STAY_SIGNED_IN_DAYS,
  useAccounts,
  useAuthStore,
  useCanEnterApp,
  wantsToChooseAccount,
} from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;

function session(id: string, refreshToken = `refresh-${id}`): AuthSessionInput {
  return {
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
    accessToken: `access-${id}`,
    refreshToken,
    accessTokenExpiresAt: Date.now() + DAY_MS,
    refreshTokenExpiresAt: Date.now() + 30 * DAY_MS,
    sessionMode: "api",
  };
}

const { actions } = useAuthStore.getState();
const getUserId = () => useAuthStore.getState().user?.id;

async function getAccounts() {
  const { result, unmount } = await renderHook(() => useAccounts());
  const accounts = result.current;
  await unmount();
  return accounts;
}
const summarize = (accounts: SavedAccount[]) =>
  accounts.map((account) => [account.user.id, needsPassword(account)]);

const fetchMock = jest.fn();

beforeEach(() => {
  globalThis.fetch = fetchMock;
  fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => ({}) });
  useAuthStore.setState(useAuthStore.getInitialState());
});

afterEach(() => jest.useRealTimers());

it("keeps the accounts that signed in before", async () => {
  actions.setSession(session("an"));
  actions.setSession(session("binh"));
  expect(summarize(await getAccounts())).toEqual([
    ["binh", false],
    ["an", false],
  ]);

  actions.setSession(session("an", "newer"));
  expect(summarize(await getAccounts())).toEqual([
    ["an", false],
    ["binh", false],
  ]);
});

it("switches without a password and goes straight into the app", async () => {
  actions.setSession(session("an"));
  actions.setSession(session("binh"));
  const canEnter = await renderHook(() => useCanEnterApp());
  expect(canEnter.result.current).toBe(false);

  await act(() => actions.switchAccount("an"));
  expect(useAuthStore.getState()).toMatchObject({
    user: { id: "an" },
    refreshToken: "refresh-an",
  });
  expect(canEnter.result.current).toBe(true);

  await act(() => chooseAccount());
  expect(canEnter.result.current).toBe(false);
  expect(wantsToChooseAccount()).toBe(true);
  expect(getUserId()).toBe("an");
});

it("asks for the password after a while without use", async () => {
  actions.setSession(session("an"));
  actions.setSession(session("binh"));
  const start = Date.now();
  jest.useFakeTimers({ now: start + (STAY_SIGNED_IN_DAYS - 1) * DAY_MS });
  enterApp();
  expect(summarize(await getAccounts())).toEqual([
    ["binh", false],
    ["an", false],
  ]);
  jest.setSystemTime(start + (STAY_SIGNED_IN_DAYS + 1) * DAY_MS);
  expect(summarize(await getAccounts())).toEqual([
    ["binh", false],
    ["an", true],
  ]);
});

it("does not lock out sessions from before there were several accounts", async () => {
  actions.setSession(session("an"));
  useAuthStore.setState({ lastUsedAt: null });
  expect(summarize(await getAccounts())).toEqual([["an", false]]);
});

it("lists an account that signed out, but only opens it with a password", async () => {
  actions.setSession(session("an"));
  actions.setSession(session("binh"));
  await logoutAccount();
  expect(getUserId()).toBeUndefined();
  expect(summarize(await getAccounts())).toEqual([
    ["binh", true],
    ["an", false],
  ]);
  actions.switchAccount("binh");
  expect(getUserId()).toBeUndefined();

  await logoutAccount("an");
  expect(fetchMock.mock.calls.map(([, { body }]) => body)).toEqual([
    JSON.stringify({ refreshToken: "refresh-binh" }),
    JSON.stringify({ refreshToken: "refresh-an" }),
  ]);
  actions.forgetAccount("binh");
  expect(summarize(await getAccounts())).toEqual([["an", true]]);
});

it("gives new tokens to the account they are for", async () => {
  actions.setSession(session("an"));
  let answer: (response: unknown) => void = () => {};
  fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  const refresh = refreshAuthSession();
  actions.setSession(session("binh"));
  answer({ ok: true, json: async () => session("an", "newer") });
  await refresh;

  expect(useAuthStore.getState().refreshToken).toBe("refresh-binh");
  expect((await getAccounts())[1].tokens?.refreshToken).toBe("newer");
});

it("only ends a session that the server refuses", async () => {
  actions.setSession(session("an"));
  fetchMock.mockResolvedValue({
    ok: false,
    status: 500,
    json: async () => ({}),
  });
  await expect(refreshAuthSession()).rejects.toThrow();
  expect(getUserId()).toBe("an");

  fetchMock.mockResolvedValue({
    ok: false,
    status: 401,
    json: async () => ({}),
  });
  await expect(refreshAuthSession()).rejects.toThrow();
  expect(getUserId()).toBeUndefined();
  expect(summarize(await getAccounts())).toEqual([["an", true]]);
});
