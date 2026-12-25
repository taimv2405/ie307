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
});

export type AuthUser = z.infer<typeof authUserSchema>;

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
});

type AuthState = z.infer<typeof authStateSchema>;

const INITIAL_AUTH_STATE: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  sessionMode: null,
  rotationCount: 0,
};

const LEGACY_DEMO_EMAILS = new Set([
  "learner.ie307@gmail.com",
  "admin.ie307@gmail.com",
]);

// Kept in memory on purpose: every launch starts again at the welcome card.
const useEntryStore = create(() => ({ hasEntered: false }));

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
      useEntryStore.setState({ hasEntered: false });
      set({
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
      set({
        user: session.user,
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        accessTokenExpiresAt: session.accessTokenExpiresAt,
        refreshTokenExpiresAt: session.refreshTokenExpiresAt,
        sessionMode: session.sessionMode,
        rotationCount: get().rotationCount + 1,
      });
    },
    signOut() {
      useEntryStore.setState({ hasEntered: false });
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        accessTokenExpiresAt: null,
        refreshTokenExpiresAt: null,
        sessionMode: null,
        rotationCount: 0,
      });
    },
    switchRole(role: UserRole) {
      const current = get().user;
      if (!current) return;
      set({ user: { ...current, role } });
    },
    updateUser(patch: Partial<AuthUser>) {
      const current = get().user;
      if (!current) return;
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
  useEntryStore.setState({ hasEntered: true });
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
