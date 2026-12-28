import {
  JLPT_LEVELS,
  shownCitySchema,
  shownInterestsSchema,
  shownLookSchema,
} from "@ie307/contracts";
import { z } from "zod";
import { create } from "zustand";

import { createPersistedStore } from "@/lib/persisted-store";

export const USER_ROLES = ["learner", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const AUTH_PROVIDERS = ["email", "google"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export const SESSION_MODES = ["api"] as const;
export type SessionMode = (typeof SESSION_MODES)[number];

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  role: z.enum(USER_ROLES),
  provider: z.enum(AUTH_PROVIDERS),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable().default(null),
  jlptLevel: z.enum(JLPT_LEVELS).default("N5"),
  // Also null for sessions saved before learners could set a city.
  city: shownCitySchema,
  look: shownLookSchema,
  interests: shownInterestsSchema,
  // Defaults for sessions saved before these existed.
  hideCity: z.boolean().default(false),
  hideOnline: z.boolean().default(false),
  /** False for accounts that only sign in with Google. */
  hasPassword: z.boolean().default(true),
  /** A new account that was not asked the first questions yet. */
  needsSetup: z.boolean().default(false),
});

export type AuthUser = z.infer<typeof authUserSchema>;

const DAY_MS = 24 * 60 * 60 * 1000;
/** An account that nobody opened for this long asks for its password again. */
export const STAY_SIGNED_IN_DAYS = 7;

const accountTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessTokenExpiresAt: z.number(),
  refreshTokenExpiresAt: z.number(),
  sessionMode: z.enum(SESSION_MODES),
});

const savedAccountSchema = z.object({
  user: authUserSchema,
  /** Null once signed out: the account stays listed, without a way in. */
  tokens: accountTokensSchema.nullable(),
  lastUsedAt: z.number().nullable(),
});
export type SavedAccount = z.infer<typeof savedAccountSchema>;

export type AuthSessionInput = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  sessionMode: SessionMode;
};

const authStateSchema = z.object({
  user: authUserSchema.nullable(),
  accessToken: z.string().nullable(),
  refreshToken: z.string().nullable(),
  accessTokenExpiresAt: z.number().nullable(),
  refreshTokenExpiresAt: z.number().nullable(),
  sessionMode: z.enum(SESSION_MODES).nullable(),
  rotationCount: z.number(),
  // Null for sessions saved before a device could hold several accounts.
  lastUsedAt: z.number().nullable().default(null),
  /** The other accounts on this device, the last used one first. */
  otherAccounts: z.array(savedAccountSchema).catch([]),
});

type AuthState = z.infer<typeof authStateSchema>;

const SIGNED_OUT = {
  user: null,
  accessToken: null,
  refreshToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  sessionMode: null,
  rotationCount: 0,
  lastUsedAt: null,
} satisfies Partial<AuthState>;

const INITIAL_AUTH_STATE: AuthState = { ...SIGNED_OUT, otherAccounts: [] };

const LEGACY_DEMO_EMAILS = new Set([
  "learner.ie307@gmail.com",
  "admin.ie307@gmail.com",
]);

type Entry = {
  hasEntered: boolean;
  /** Opens the list of accounts instead of the welcome card. */
  isChoosing: boolean;
};

// Kept in memory on purpose: every launch starts again at the welcome card.
const useEntryStore = create<Entry>(() => ({
  hasEntered: false,
  isChoosing: false,
}));

/** The signed-in account as it would be listed. */
function getCurrent(state: AuthState): SavedAccount | null {
  if (!state.user) return null;
  const tokens = accountTokensSchema.safeParse({
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
    accessTokenExpiresAt: state.accessTokenExpiresAt,
    refreshTokenExpiresAt: state.refreshTokenExpiresAt,
    sessionMode: state.sessionMode,
  });
  return {
    user: state.user,
    tokens: tokens.data ?? null,
    lastUsedAt: state.lastUsedAt,
  };
}

/** Every account on this device, the signed-in one first. */
function getAccounts(state: AuthState): SavedAccount[] {
  const current = getCurrent(state);
  return current ? [current, ...state.otherAccounts] : state.otherAccounts;
}

const without = (accounts: SavedAccount[], userId: string) =>
  accounts.filter(({ user }) => user.id !== userId);

export const useAuthStore = createPersistedStore({
  name: "authSession",
  version: 5,
  schema: authStateSchema,
  initialState: INITIAL_AUTH_STATE,
  migrate: (persistedState, version) => {
    const parsed = authStateSchema.safeParse(persistedState);
    if (!parsed.success) {
      return INITIAL_AUTH_STATE;
    }
    const existingUser = parsed.data.user;
    if (
      version < 4 &&
      existingUser &&
      (existingUser.id.startsWith("google-demo-") ||
        existingUser.id.startsWith("local-") ||
        LEGACY_DEMO_EMAILS.has(existingUser.email.toLowerCase()))
    ) {
      return INITIAL_AUTH_STATE;
    }
    return parsed.data;
  },
  actions: (set, get) => ({
    setSession(session: AuthSessionInput) {
      useEntryStore.setState({ hasEntered: false, isChoosing: false });
      set({
        lastUsedAt: Date.now(),
        otherAccounts: without(getAccounts(get()), session.user.id),
        user: session.user,
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        accessTokenExpiresAt: session.accessTokenExpiresAt,
        refreshTokenExpiresAt: session.refreshTokenExpiresAt,
        sessionMode: session.sessionMode,
        rotationCount: 0,
      });
    },
    rotateTokens(session: AuthSessionInput) {
      // The learner can have changed accounts while the new tokens were coming.
      if (get().user?.id !== session.user.id) {
        const { user, ...tokens } = session;
        set({
          otherAccounts: get().otherAccounts.map((account) =>
            account.user.id === user.id && account.tokens
              ? { ...account, user, tokens }
              : account,
          ),
        });
        return;
      }
      set({
        user: session.user,
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        accessTokenExpiresAt: session.accessTokenExpiresAt,
        refreshTokenExpiresAt: session.refreshTokenExpiresAt,
        sessionMode: session.sessionMode,
        rotationCount: get().rotationCount + 1,
        lastUsedAt: Date.now(),
      });
    },
    /** The account stays listed on this device, but asks for its password. */
    signOut(userId?: string) {
      const state = get();
      const endedId = userId ?? state.user?.id;
      const end = (accounts: SavedAccount[]) =>
        accounts.map((account) =>
          account.user.id === endedId ? { ...account, tokens: null } : account,
        );
      if (endedId !== state.user?.id) {
        set({ otherAccounts: end(state.otherAccounts) });
        return;
      }
      useEntryStore.setState({ hasEntered: false, isChoosing: false });
      set({ ...SIGNED_OUT, otherAccounts: end(getAccounts(state)) });
    },
    /** Opens the app as another account on this device. */
    switchAccount(userId: string) {
      const chosen = get().otherAccounts.find(({ user }) => user.id === userId);
      if (!chosen?.tokens) return;
      set({
        user: chosen.user,
        ...chosen.tokens,
        rotationCount: 0,
        lastUsedAt: Date.now(),
        otherAccounts: without(getAccounts(get()), userId),
      });
      useEntryStore.setState({ hasEntered: true, isChoosing: false });
    },
    forgetAccount(userId: string) {
      set({ otherAccounts: without(get().otherAccounts, userId) });
    },
    markUsed() {
      set({ lastUsedAt: Date.now() });
    },
    switchRole(role: UserRole) {
      const current = get().user;
      if (!current) return;
      set({ user: { ...current, role } });
    },
    updateUser(patch: Partial<AuthUser>) {
      const current = get().user;
      if (!current || (patch.id ?? current.id) !== current.id) return;
      set({ user: { ...current, ...patch } });
    },
  }),
});

export function isTokenExpiring(
  expiresAt: number | null,
  skewMs = 30_000,
): boolean {
  if (expiresAt === null) return true;
  return Date.now() + skewMs >= expiresAt;
}

export function hasRole(user: AuthUser | null, ...roles: UserRole[]): boolean {
  if (!user) return false;
  return roles.includes(user.role);
}

export function useAuthUser() {
  return useAuthStore((state) => state.user);
}

export function useAuthSessionMeta() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const accessTokenExpiresAt = useAuthStore(
    (state) => state.accessTokenExpiresAt,
  );
  const refreshTokenExpiresAt = useAuthStore(
    (state) => state.refreshTokenExpiresAt,
  );
  const sessionMode = useAuthStore((state) => state.sessionMode);
  const rotationCount = useAuthStore((state) => state.rotationCount);

  return {
    accessToken,
    refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
    sessionMode,
    rotationCount,
  };
}

export function selectIsAuthenticated(state: AuthState) {
  return (
    state.user !== null &&
    state.accessToken !== null &&
    state.refreshToken !== null
  );
}

export function useIsAuthenticated() {
  return useAuthStore(selectIsAuthenticated);
}

/** Leaves the welcome card for the app. */
export function enterApp() {
  useAuthStore.getState().actions.markUsed();
  useEntryStore.setState({ hasEntered: true, isChoosing: false });
}

/** Leaves the app for the list of accounts, without signing out. */
export function chooseAccount() {
  useAuthStore.getState().actions.markUsed();
  useEntryStore.setState({ hasEntered: false, isChoosing: true });
}

export function hasEnteredApp() {
  return useEntryStore.getState().hasEntered;
}

export function wantsToChooseAccount() {
  return useEntryStore.getState().isChoosing;
}

/** Every account on this device, the signed-in one first. */
export function useAccounts() {
  return getAccounts(useAuthStore());
}

export function needsPassword({ tokens, lastUsedAt }: SavedAccount) {
  const now = Date.now();
  return (
    tokens === null ||
    tokens.refreshTokenExpiresAt <= now ||
    (lastUsedAt !== null && lastUsedAt + STAY_SIGNED_IN_DAYS * DAY_MS <= now)
  );
}

/** Signed in and past the welcome card. */
export function useCanEnterApp() {
  const isAuthenticated = useIsAuthenticated();
  const hasEntered = useEntryStore((state) => state.hasEntered);
  return isAuthenticated && hasEntered;
}

export function useAuthActions() {
  return useAuthStore((state) => state.actions);
}

export function useHasRole(...roles: UserRole[]) {
  const user = useAuthUser();
  return hasRole(user, ...roles);
}
