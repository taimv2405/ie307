import type {
  CityId,
  InterestId,
  JlptLevel,
  ProfileLook,
} from "@ie307/contracts";

import { API_URL } from "@/lib/api";
import i18n, { toAppLanguage } from "@/lib/i18n";

import { AuthError, createOfflineError, createServerError } from "./auth-error";
import {
  useAuthStore,
  type AuthSessionInput,
  type AuthUser,
  type UserRole,
} from "./index";

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type ForgotPasswordResponse = {
  sent: boolean;
  expiresInMinutes: number;
  delivery: "smtp";
};

export type VerifyResetCodePayload = {
  email: string;
  code: string;
};

export type ResetPasswordPayload = {
  email: string;
  code: string;
  newPassword: string;
};

export type UpdateProfilePayload = {
  name?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  jlptLevel?: JlptLevel;
  city?: CityId | null;
  look?: ProfileLook | null;
  interests?: InterestId[];
  hideCity?: boolean;
  hideOnline?: boolean;
  finishSetup?: true;
};

export type ChangePasswordPayload = {
  currentPassword?: string;
  newPassword: string;
};

export type GoogleAuthPayload = {
  idToken?: string;
  accessToken?: string;
  code?: string;
  codeVerifier?: string;
  redirectUri?: string;
};

type ApiAuthUser = Omit<
  AuthUser,
  | "id"
  | "bio"
  | "jlptLevel"
  | "city"
  | "look"
  | "interests"
  | "hideCity"
  | "hideOnline"
  | "hasPassword"
  | "needsSetup"
> & {
  id: string | number;
  bio?: string | null;
  jlptLevel?: JlptLevel;
  city?: CityId | null;
  look?: ProfileLook | null;
  interests?: InterestId[];
  hideCity?: boolean;
  hideOnline?: boolean;
  hasPassword?: boolean;
  needsSetup?: boolean;
};

type ApiAuthPayload = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  user: ApiAuthUser;
};

function mapApiUser(user: ApiAuthUser): AuthUser {
  return {
    ...user,
    id: String(user.id),
    bio: user.bio ?? null,
    jlptLevel: user.jlptLevel ?? "N5",
    city: user.city ?? null,
    look: user.look ?? null,
    interests: user.interests ?? [],
    hideCity: user.hideCity ?? false,
    hideOnline: user.hideOnline ?? false,
    hasPassword: user.hasPassword ?? user.provider === "email",
    needsSetup: user.needsSetup ?? false,
  };
}

function mapApiSession(data: ApiAuthPayload): AuthSessionInput {
  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    accessTokenExpiresAt: data.accessTokenExpiresAt,
    refreshTokenExpiresAt: data.refreshTokenExpiresAt,
    user: mapApiUser(data.user),
    sessionMode: "api",
  };
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) {
      return body.message.join(", ");
    }
    if (typeof body.message === "string") {
      return body.message;
    }
  } catch {
    // ignore JSON parse error
  }
  return `Request failed (${response.status})`;
}

async function apiJsonFetch<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw createOfflineError();
  }
  if (!response.ok) {
    throw createServerError(await parseErrorMessage(response));
  }
  return (await response.json()) as T;
}

export async function registerAccount(
  payload: RegisterPayload,
): Promise<AuthSessionInput> {
  const data = await apiJsonFetch<ApiAuthPayload>("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    }),
  });
  return mapApiSession(data);
}

export async function loginAccount(
  payload: LoginPayload,
): Promise<AuthSessionInput> {
  const data = await apiJsonFetch<ApiAuthPayload>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    }),
  });
  return mapApiSession(data);
}

export async function requestPasswordReset(
  emailRaw: string,
): Promise<ForgotPasswordResponse> {
  return apiJsonFetch<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: emailRaw.trim().toLowerCase(),
      language: toAppLanguage(i18n.resolvedLanguage),
    }),
  });
}

export async function verifyPasswordResetCode(
  payload: VerifyResetCodePayload,
): Promise<{ valid: boolean }> {
  return apiJsonFetch<{ valid: boolean }>("/auth/verify-reset-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      code: payload.code.trim(),
    }),
  });
}

export async function resetPasswordWithCode(
  payload: ResetPasswordPayload,
): Promise<{ reset: boolean }> {
  return apiJsonFetch<{ reset: boolean }>("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      code: payload.code.trim(),
      newPassword: payload.newPassword,
    }),
  });
}

export async function signInWithGoogleCredentials(
  payload: GoogleAuthPayload,
): Promise<AuthSessionInput> {
  if (
    !payload.idToken &&
    !payload.accessToken &&
    !(payload.code && payload.redirectUri)
  ) {
    throw new Error("Missing Google authentication credentials");
  }

  const data = await apiJsonFetch<ApiAuthPayload>("/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      idToken: payload.idToken,
      accessToken: payload.accessToken,
      code: payload.code,
      codeVerifier: payload.codeVerifier,
      redirectUri: payload.redirectUri,
    }),
  });
  return mapApiSession(data);
}

const inflightRefreshes = new Map<string, Promise<AuthSessionInput>>();

export async function refreshAuthSession(): Promise<AuthSessionInput> {
  const state = useAuthStore.getState();
  if (!state.refreshToken || !state.user) {
    throw new Error("No refresh token available");
  }
  const userId = state.user.id;
  const inflight = inflightRefreshes.get(userId);
  if (inflight) {
    return inflight;
  }

  const run = async (): Promise<AuthSessionInput> => {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: state.refreshToken }),
    });
    if (!response.ok) {
      // Anything else is a passing server problem, not the end of the session.
      if (response.status === 401) state.actions.signOut(userId);
      throw createServerError(await parseErrorMessage(response));
    }
    const rotated = mapApiSession((await response.json()) as ApiAuthPayload);
    state.actions.rotateTokens(rotated);
    return rotated;
  };

  const refresh = run().finally(() => inflightRefreshes.delete(userId));
  inflightRefreshes.set(userId, refresh);
  return refresh;
}

/** Signs out the current account, or another one on this device. */
export async function logoutAccount(userId?: string): Promise<void> {
  const state = useAuthStore.getState();
  const refreshToken =
    userId === undefined || userId === state.user?.id
      ? state.refreshToken
      : state.otherAccounts.find(({ user }) => user.id === userId)?.tokens
          ?.refreshToken;
  state.actions.signOut(userId);

  if (refreshToken) {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore network error on logout
    }
  }
}

export async function authorizedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  let state = useAuthStore.getState();
  const userId = state.user?.id;
  const assertSameAccount = () => {
    if (useAuthStore.getState().user?.id !== userId) {
      throw new Error("The account changed during this request");
    }
  };
  if (
    state.refreshToken &&
    (state.accessTokenExpiresAt === null ||
      Date.now() + 30_000 >= state.accessTokenExpiresAt)
  ) {
    await refreshAuthSession();
    assertSameAccount();
    state = useAuthStore.getState();
  }

  const buildHeaders = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  };

  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
  let response = await fetch(url, {
    ...init,
    headers: buildHeaders(state.accessToken),
  });

  if (response.status === 401 && useAuthStore.getState().refreshToken) {
    assertSameAccount();
    await refreshAuthSession();
    assertSameAccount();
    const nextToken = useAuthStore.getState().accessToken;
    response = await fetch(url, {
      ...init,
      headers: buildHeaders(nextToken),
    });
  }

  return response;
}

async function accountFetch(path: string, init: RequestInit) {
  try {
    return await authorizedFetch(path, init);
  } catch (error) {
    throw error instanceof AuthError ? error : createOfflineError();
  }
}

export async function fetchCurrentProfile(): Promise<AuthUser> {
  const response = await authorizedFetch("/auth/me", { method: "GET" });
  if (!response.ok) {
    throw createServerError(await parseErrorMessage(response));
  }
  const fetched = (await response.json()) as ApiAuthUser;
  const mapped = mapApiUser(fetched);
  useAuthStore.getState().actions.updateUser(mapped);
  return mapped;
}

export async function updateProfile(
  payload: UpdateProfilePayload,
): Promise<AuthUser> {
  const response = await accountFetch("/auth/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw createServerError(await parseErrorMessage(response));
  }
  const updated = (await response.json()) as ApiAuthUser;
  const mapped = mapApiUser(updated);
  useAuthStore.getState().actions.updateUser(mapped);
  return mapped;
}

export async function changePassword(
  payload: ChangePasswordPayload,
): Promise<{ updated: boolean }> {
  const response = await accountFetch("/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw createServerError(await parseErrorMessage(response));
  }
  useAuthStore.getState().actions.updateUser({ hasPassword: true });
  return (await response.json()) as { updated: boolean };
}
