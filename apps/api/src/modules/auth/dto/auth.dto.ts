import { z } from "zod";
import type { AuthUser } from "../../../common/types/auth.types.js";

const text = z.string().refine((value) => !value.includes("\0"), {
  error: "Text must not contain null characters",
});

export const registerSchema = z.object({
  email: text,
  password: text,
  name: text,
});
export type RegisterDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email: text, password: text });
export type LoginDto = z.infer<typeof loginSchema>;

export const googleLoginSchema = z.object({
  idToken: text.optional(),
  accessToken: text.optional(),
  code: text.optional(),
  codeVerifier: text.optional(),
  redirectUri: text.optional(),
});
export type GoogleLoginDto = z.infer<typeof googleLoginSchema>;

export const refreshTokenSchema = z.object({ refreshToken: text });
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  user: AuthUser;
}

export const forgotPasswordSchema = z.object({ email: text });
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export interface ForgotPasswordResponseDto {
  sent: boolean;
  expiresInMinutes: number;
  delivery: "smtp";
}

export const verifyResetCodeSchema = z.object({ email: text, code: text });
export type VerifyResetCodeDto = z.infer<typeof verifyResetCodeSchema>;

export const resetPasswordSchema = verifyResetCodeSchema.extend({
  newPassword: text,
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const updateProfileSchema = z.object({
  name: text.optional(),
  avatarUrl: text.nullish(),
});
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: text.optional(),
  newPassword: text,
});
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
