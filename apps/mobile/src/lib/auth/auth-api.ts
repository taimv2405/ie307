import { logger } from "@/lib/logger";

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

type ApiAuthPayload = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  user: Omit<AuthUser, "id"> & { id: string | number };
};

function getApiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "") ?? "";
  if (!url) {
    throw new Error(
      "API server is not configured (set EXPO_PUBLIC_API_URL in apps/mobile/.env).",
    );
  }
  return url;
}

function mapApiSession(data: ApiAuthPayload): AuthSessionInput {
  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    accessTokenExpiresAt: data.accessTokenExpiresAt,
    refreshTokenExpiresAt: data.refreshTokenExpiresAt,
    user: { ...data.user, id: String(data.user.id) },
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
  const baseUrl = getApiBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, init);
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
    body: JSON.stringify({ email: emailRaw.trim().toLowerCase() }),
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

async function renewOwnSession({
  email,
  newPassword,
}: Pick<ResetPasswordPayload, "email" | "newPassword">) {
  const { user, actions } = useAuthStore.getState();
  if (user?.email !== email.trim().toLowerCase()) {
    return;
  }
  try {
    const session = await loginAccount({ email, password: newPassword });
    if (useAuthStore.getState().user?.id === session.user.id) {
      actions.rotateTokens(session);
    }
  } catch (error) {
    logger.error("auth: could not renew the session after a reset", error);
  }
}

export async function resetPasswordWithCode(
  payload: ResetPasswordPayload,
): Promise<{ reset: boolean }> {
  const result = await apiJsonFetch<{ reset: boolean }>(
    "/auth/reset-password",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        code: payload.code.trim(),
        newPassword: payload.newPassword,
      }),
    },
  );
  await renewOwnSession(payload);
  return result;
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

let inflightRefresh: Promise<AuthSessionInput> | null = null;

export async function refreshAuthSession(): Promise<AuthSessionInput> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  const run = async (): Promise<AuthSessionInput> => {
    const state = useAuthStore.getState();
    if (!state.refreshToken || !state.user) {
      throw new Error("No refresh token available");
    }

    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: state.refreshToken }),
    });
    const isSameSession = () =>
      useAuthStore.getState().refreshToken === state.refreshToken;
    if (!response.ok) {
      const isRefused = response.status === 400 || response.status === 401;
      if (isRefused && isSameSession()) {
        state.actions.signOut();
      }
      throw createServerError(await parseErrorMessage(response));
    }
    const rotated = mapApiSession((await response.json()) as ApiAuthPayload);
    if (!isSameSession()) {
      throw new Error("The session ended while it was being refreshed");
    }
    state.actions.rotateTokens(rotated);
    return rotated;
  };

  inflightRefresh = run().finally(() => {
    inflightRefresh = null;
  });

  return inflightRefresh;
}

export async function logoutAccount(): Promise<void> {
  const { refreshToken, actions } = useAuthStore.getState();
  actions.signOut();

  const baseUrl =
    process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "") ?? "";
  if (baseUrl && refreshToken) {
    try {
      await fetch(`${baseUrl}/auth/logout`, {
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
  const baseUrl = getApiBaseUrl();

  let state = useAuthStore.getState();
  if (
    state.refreshToken &&
    (state.accessTokenExpiresAt === null ||
      Date.now() + 30_000 >= state.accessTokenExpiresAt)
  ) {
    await refreshAuthSession();
    state = useAuthStore.getState();
  }

  const buildHeaders = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  };

  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  let response = await fetch(url, {
    ...init,
    headers: buildHeaders(state.accessToken),
  });

  if (response.status === 401 && useAuthStore.getState().refreshToken) {
    await refreshAuthSession();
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
  const updated = (await response.json()) as Omit<AuthUser, "id"> & {
    id: string | number;
  };
  const mapped: AuthUser = { ...updated, id: String(updated.id) };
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
  return (await response.json()) as { updated: boolean };
}
