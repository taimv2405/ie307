import type { JlptLevel } from "@ie307/contracts";
import type { AuthUser } from "../../../common/types/auth.types.js";

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface GoogleLoginDto {
  idToken?: string;
  accessToken?: string;
  code?: string;
  codeVerifier?: string;
  redirectUri?: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  user: AuthUser;
}

export interface ForgotPasswordDto {
  email: string;
  /** The language the app is in. Older versions of the app leave it out. */
  language?: unknown;
}

export interface ForgotPasswordResponseDto {
  sent: boolean;
  expiresInMinutes: number;
  delivery: "smtp";
}

export interface VerifyResetCodeDto {
  email: string;
  code: string;
}

export interface ResetPasswordDto {
  email: string;
  code: string;
  newPassword: string;
}

export interface UpdateProfileDto {
  name?: string;
  avatarUrl?: string | null;
  bio?: string | null;
  jlptLevel?: JlptLevel;
  city?: string | null;
  look?: unknown;
  interests?: unknown;
  hideCity?: unknown;
  hideOnline?: unknown;
  /** Ends the first few questions, answered or not. */
  finishSetup?: unknown;
}

export interface ChangePasswordDto {
  currentPassword?: string;
  newPassword: string;
}
