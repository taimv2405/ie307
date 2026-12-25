import i18n from "@/lib/i18n";
import { logger } from "@/lib/logger";

const KEY_BY_MESSAGE = {
  "Avatar image is too large": "auth.errors.photoTooLarge",
  "Current password is incorrect": "auth.errors.wrongCurrentPassword",
  "Current password is required": "settings.password.currentRequired",
  "Email chưa được đăng ký tài khoản": "auth.errors.emailUnknown",
  "Email is already registered": "auth.errors.emailTaken",
  "Failed to send verification email via Gmail SMTP": "auth.errors.mailFailed",
  "Gmail SMTP is not configured on the server": "auth.errors.mailFailed",
  "Google email is not verified": "auth.errors.googleUnverified",
  "Invalid avatar image format": "settings.profile.invalidUrl",
  "Invalid email address": "auth.errors.invalidEmail",
  "Invalid email or password": "auth.errors.wrongCredentials",
  "Invalid or expired verification code": "auth.errors.codeExpired",
  "Invalid verification code": "auth.reset.codeWrong",
  "Name must be at least 2 characters": "auth.errors.nameShort",
  "Name must be between 2 and 80 characters": "auth.errors.nameLength",
  "Password must be at least 6 characters": "auth.errors.passwordShort",
  "Too many failed attempts. Please request a new code.":
    "auth.errors.tooManyCodes",
  "Too many verification codes requested. Try again later.":
    "auth.errors.tooManyEmails",
} as const;

function isKnown(message: string): message is keyof typeof KEY_BY_MESSAGE {
  return Object.hasOwn(KEY_BY_MESSAGE, message);
}

export class AuthError extends Error {}

export function createServerError(message: string) {
  if (isKnown(message)) {
    return new AuthError(i18n.t(KEY_BY_MESSAGE[message]));
  }
  logger.error(`auth: the server answered "${message}"`);
  return new AuthError(i18n.t("auth.errors.unexpected"));
}

export function createOfflineError() {
  return new AuthError(i18n.t("auth.errors.offline"));
}
