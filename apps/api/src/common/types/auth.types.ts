import type {
  CityId,
  InterestId,
  JlptLevel,
  ProfileLook,
} from "@ie307/contracts";
import type { Request } from "express";

export type UserRole = "learner" | "admin";
export type AuthProvider = "email" | "google";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  provider: AuthProvider;
  avatarUrl: string | null;
  bio: string | null;
  jlptLevel: JlptLevel;
  city: CityId | null;
  look: ProfileLook | null;
  interests: InterestId[];
  /** The learner still sees their own city, others do not. */
  hideCity: boolean;
  hideOnline: boolean;
  /** Accounts that only use Google have none. */
  hasPassword: boolean;
  /** New learners are asked a few questions first. */
  needsSetup: boolean;
}

export interface AccessTokenPayload {
  type: "access";
  sub: number;
  email: string;
  name: string;
  role: UserRole;
  provider: AuthProvider;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  type: "refresh";
  sub: number;
  role: UserRole;
  jti: string;
  familyId: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AccessTokenPayload;
}
