import {
  cityIdSchema,
  interestsSchema,
  JLPT_LEVELS,
  type JlptLevel,
  profileLookSchema,
  shownInterestsSchema,
  shownLookSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { canUseLook } from "../../../climb/climb-reward.js";
import { MailService } from "../../../common/services/mail.service.js";
import type { AuthUser, UserRole } from "../../../common/types/auth.types.js";
import {
  passwordResetTokens,
  refreshTokens,
  users,
} from "../../../database/schema/index.js";
import type {
  AuthResponseDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  ForgotPasswordResponseDto,
  GoogleLoginDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyResetCodeDto,
} from "../dto/auth.dto.js";
import {
  DEFAULT_RESET_CODE_TTL_MINUTES,
  generateResetCode,
  generateTokenId,
  hashPassword,
  hashResetCode,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from "../utils/auth.crypto.js";

const MAX_RESET_CODE_ATTEMPTS = 5;

interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const VALID_JLPT_LEVELS = new Set<string>(JLPT_LEVELS);
const MAX_BIO_LENGTH = 240;

function normalizeJlptLevel(raw: string | null | undefined): JlptLevel {
  if (raw && VALID_JLPT_LEVELS.has(raw)) {
    return raw as JlptLevel;
  }
  return "N5";
}

@Injectable()
export class AuthService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  private getAccessSecret(): string {
    return (
      this.config.get<string>("JWT_ACCESS_SECRET") ??
      this.config.get<string>("JWT_SECRET") ??
      "ie307-dev-jwt-secret"
    );
  }

  private getRefreshSecret(): string {
    return (
      this.config.get<string>("JWT_REFRESH_SECRET") ??
      `${this.getAccessSecret()}:refresh`
    );
  }

  private toAuthUser(row: typeof users.$inferSelect): AuthUser {
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      provider: row.provider,
      avatarUrl: row.avatarUrl,
      bio: row.bio ?? null,
      jlptLevel: normalizeJlptLevel(row.jlptLevel),
      city: cityIdSchema.safeParse(row.city).data ?? null,
      look: shownLookSchema.parse(row.look),
      interests: shownInterestsSchema.parse(row.interests),
      hideCity: row.hideCity,
      hideOnline: row.hideOnline,
      hasPassword: row.passwordHash !== null,
      needsSetup: row.setUpAt === null,
    };
  }

  private async issueTokenPair(
    row: typeof users.$inferSelect,
    familyId = generateTokenId(),
  ): Promise<AuthResponseDto> {
    const user = this.toAuthUser(row);
    const access = signAccessToken(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        provider: user.provider,
      },
      this.getAccessSecret(),
    );

    const refresh = signRefreshToken(
      {
        sub: user.id,
        role: user.role,
        jti: generateTokenId(),
        familyId,
      },
      this.getRefreshSecret(),
    );

    await this.db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hashToken(refresh.token),
      familyId,
      expiresAt: new Date(refresh.expiresAt),
    });

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshTokenExpiresAt: refresh.expiresAt,
      user,
    };
  }

  async register(input: RegisterDto): Promise<AuthResponseDto> {
    const email = normalizeEmail(input.email ?? "");
    const name = (input.name ?? "").trim();
    const password = input.password ?? "";

    if (!isValidEmail(email)) {
      throw new BadRequestException("Invalid email address");
    }
    if (name.length < 2) {
      throw new BadRequestException("Name must be at least 2 characters");
    }
    if (password.length < 6) {
      throw new BadRequestException("Password must be at least 6 characters");
    }

    const existing = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing.length > 0) {
      throw new ConflictException("Email is already registered");
    }

    const passwordHash = await hashPassword(password);
    const [created] = await this.db
      .insert(users)
      .values({
        email,
        name,
        passwordHash,
        role: "learner",
        provider: "email",
      })
      .returning();

    if (!created) {
      throw new BadRequestException("Failed to create account");
    }
    return this.issueTokenPair(created);
  }

  async login(input: LoginDto): Promise<AuthResponseDto> {
    const email = normalizeEmail(input.email ?? "");
    const password = input.password ?? "";

    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!found?.passwordHash) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const valid = await verifyPassword(password, found.passwordHash);
    if (!valid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.issueTokenPair(found);
  }

  private getAllowedGoogleClientIds(): string[] {
    return [
      this.config.get<string>("GOOGLE_CLIENT_ID"),
      this.config.get<string>("GOOGLE_WEB_CLIENT_ID"),
      this.config.get<string>("GOOGLE_ANDROID_CLIENT_ID"),
      this.config.get<string>("GOOGLE_IOS_CLIENT_ID"),
    ]
      .map((value) => value?.trim() ?? "")
      .filter((value) => value.length > 0);
  }

  private async exchangeGoogleCode(input: {
    code: string;
    codeVerifier?: string;
    redirectUri: string;
  }): Promise<{ idToken?: string; accessToken?: string }> {
    const clientId =
      this.config.get<string>("GOOGLE_WEB_CLIENT_ID")?.trim() ||
      this.config.get<string>("GOOGLE_CLIENT_ID")?.trim() ||
      "";
    if (!clientId) {
      throw new BadRequestException(
        "GOOGLE_CLIENT_ID is not configured on API",
      );
    }

    const params = new URLSearchParams({
      code: input.code,
      client_id: clientId,
      redirect_uri: input.redirectUri,
      grant_type: "authorization_code",
    });
    const clientSecret = this.config
      .get<string>("GOOGLE_CLIENT_SECRET")
      ?.trim();
    if (clientSecret) {
      params.set("client_secret", clientSecret);
    }
    if (input.codeVerifier) {
      params.set("code_verifier", input.codeVerifier);
    }

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    if (!res.ok) {
      throw new UnauthorizedException(
        "Failed to exchange Google authorization code",
      );
    }
    const tokenData = (await res.json()) as {
      id_token?: string;
      access_token?: string;
    };
    return {
      idToken: tokenData.id_token,
      accessToken: tokenData.access_token,
    };
  }

  private async verifyGoogleCredentials(
    input: GoogleLoginDto,
  ): Promise<GoogleProfile> {
    let idToken = input.idToken;
    let accessToken = input.accessToken;

    if (!idToken && !accessToken && input.code && input.redirectUri) {
      const exchanged = await this.exchangeGoogleCode({
        code: input.code,
        codeVerifier: input.codeVerifier,
        redirectUri: input.redirectUri,
      });
      idToken = exchanged.idToken;
      accessToken = exchanged.accessToken;
    }

    const allowedClientIds = this.getAllowedGoogleClientIds();

    if (idToken) {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      );
      if (!res.ok) {
        throw new UnauthorizedException("Invalid Google ID token");
      }
      const data = (await res.json()) as {
        sub?: string;
        email?: string;
        email_verified?: string | boolean;
        name?: string;
        picture?: string;
        aud?: string;
      };
      if (
        allowedClientIds.length > 0 &&
        (!data.aud || !allowedClientIds.includes(data.aud))
      ) {
        throw new UnauthorizedException("Google token audience mismatch");
      }
      if (data.email_verified === false || data.email_verified === "false") {
        throw new UnauthorizedException("Google email is not verified");
      }
      if (!data.sub || !data.email) {
        throw new UnauthorizedException("Incomplete Google profile");
      }
      return {
        sub: data.sub,
        email: normalizeEmail(data.email),
        name: data.name?.trim() || data.email.split("@")[0] || "Google User",
        picture: data.picture ?? null,
      };
    }

    if (accessToken) {
      if (allowedClientIds.length > 0) {
        const infoRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
        );
        if (!infoRes.ok) {
          throw new UnauthorizedException("Invalid Google access token");
        }
        const info = (await infoRes.json()) as {
          aud?: string;
          azp?: string;
        };
        const tokenAud = info.aud || info.azp;
        if (!tokenAud || !allowedClientIds.includes(tokenAud)) {
          throw new UnauthorizedException(
            "Google access token audience mismatch",
          );
        }
      }

      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        throw new UnauthorizedException("Invalid Google access token");
      }
      const data = (await res.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (data.email_verified === false) {
        throw new UnauthorizedException("Google email is not verified");
      }
      if (!data.sub || !data.email) {
        throw new UnauthorizedException("Incomplete Google profile");
      }
      return {
        sub: data.sub,
        email: normalizeEmail(data.email),
        name: data.name?.trim() || data.email.split("@")[0] || "Google User",
        picture: data.picture ?? null,
      };
    }

    throw new BadRequestException(
      "Missing Google credentials (idToken, accessToken, or code)",
    );
  }

  async loginWithGoogle(input: GoogleLoginDto): Promise<AuthResponseDto> {
    const profile = await this.verifyGoogleCredentials(input);

    const [existing] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, profile.email))
      .limit(1);

    if (existing) {
      const [updated] = await this.db
        .update(users)
        .set({
          googleId: profile.sub,
          // A photo the learner picked here wins over the Google one.
          avatarUrl: existing.avatarUrl ?? profile.picture,
          name: existing.name || profile.name,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return this.issueTokenPair(updated ?? existing);
    }

    const [created] = await this.db
      .insert(users)
      .values({
        email: profile.email,
        name: profile.name,
        role: "learner",
        provider: "google",
        googleId: profile.sub,
        avatarUrl: profile.picture,
      })
      .returning();

    if (!created) {
      throw new BadRequestException("Failed to sign in with Google");
    }
    return this.issueTokenPair(created);
  }

  async refresh(input: RefreshTokenDto): Promise<AuthResponseDto> {
    const rawToken = input.refreshToken?.trim();
    if (!rawToken) {
      throw new BadRequestException("Missing refreshToken");
    }

    const payload = verifyRefreshToken(rawToken, this.getRefreshSecret());
    if (!payload) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    const tokenHash = hashToken(rawToken);
    const [stored] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    if (!stored) {
      throw new UnauthorizedException("Refresh token not recognized");
    }

    // Reuse detection: if an already-revoked token is replayed, revoke the entire family
    if (stored.revokedAt !== null) {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.familyId, stored.familyId),
            isNull(refreshTokens.revokedAt),
          ),
        );
      throw new UnauthorizedException("Refresh token reuse detected");
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("Refresh token expired");
    }

    // Rotate: revoke current token and issue a fresh token pair in the same family
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, stored.id));

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, stored.userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    return this.issueTokenPair(user, stored.familyId);
  }

  async logout(input: RefreshTokenDto): Promise<{ revoked: boolean }> {
    const rawToken = input.refreshToken?.trim();
    if (!rawToken) {
      return { revoked: false };
    }
    const payload = verifyRefreshToken(rawToken, this.getRefreshSecret());
    if (payload) {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.familyId, payload.familyId),
            isNull(refreshTokens.revokedAt),
          ),
        );
      return { revoked: true };
    }
    const tokenHash = hashToken(rawToken);
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
    return { revoked: true };
  }

  async getProfile(userId: number): Promise<AuthUser> {
    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!found) {
      throw new UnauthorizedException("User not found");
    }
    return this.toAuthUser(found);
  }

  async updateProfile(
    userId: number,
    input: UpdateProfileDto,
  ): Promise<AuthUser> {
    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!found) {
      throw new UnauthorizedException("User not found");
    }

    const patch: Partial<typeof users.$inferInsert> = {};

    if (input.name !== undefined) {
      const trimmedName = input.name.trim();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        throw new BadRequestException(
          "Name must be between 2 and 80 characters",
        );
      }
      patch.name = trimmedName;
    }

    if (input.avatarUrl !== undefined) {
      if (input.avatarUrl === null || input.avatarUrl.trim() === "") {
        patch.avatarUrl = null;
      } else {
        const trimmedUrl = input.avatarUrl.trim();
        const isHttpUrl = /^https?:\/\/.+/i.test(trimmedUrl);
        const isDataImage =
          /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
            trimmedUrl,
          );
        if (!isHttpUrl && !isDataImage) {
          throw new BadRequestException("Invalid avatar image format");
        }
        if (trimmedUrl.length > 700_000) {
          throw new BadRequestException("Avatar image is too large");
        }
        patch.avatarUrl = trimmedUrl;
      }
    }

    if (input.bio !== undefined) {
      if (input.bio === null || input.bio.trim() === "") {
        patch.bio = null;
      } else {
        const trimmedBio = input.bio.trim();
        if (trimmedBio.length > MAX_BIO_LENGTH) {
          throw new BadRequestException(
            `Bio must be at most ${MAX_BIO_LENGTH} characters`,
          );
        }
        patch.bio = trimmedBio;
      }
    }

    if (input.jlptLevel !== undefined) {
      if (!VALID_JLPT_LEVELS.has(input.jlptLevel)) {
        throw new BadRequestException("Invalid JLPT level");
      }
      patch.jlptLevel = input.jlptLevel;
    }

    if (input.city !== undefined) {
      const city = cityIdSchema.nullable().safeParse(input.city);
      if (!city.success) {
        throw new BadRequestException("Unknown city");
      }
      patch.city = city.data;
    }

    if (input.look !== undefined) {
      const look = profileLookSchema.nullable().safeParse(input.look);
      if (!look.success) {
        throw new BadRequestException("Invalid profile look");
      }
      if (look.data && !(await canUseLook(this.db, userId, look.data))) {
        throw new BadRequestException("Not won on the climb yet");
      }
      patch.look = look.data && {
        card: null,
        season: null,
        ...found.look,
        ...look.data,
      };
    }

    for (const setting of ["hideCity", "hideOnline"] as const) {
      const value = input[setting];
      if (value === undefined) continue;
      if (typeof value !== "boolean") {
        throw new BadRequestException(`${setting} must be true or false`);
      }
      patch[setting] = value;
    }

    if (input.finishSetup === true && found.setUpAt === null) {
      patch.setUpAt = new Date();
    }

    if (input.interests !== undefined) {
      const interests = interestsSchema.safeParse(input.interests);
      if (!interests.success) {
        throw new BadRequestException("Invalid interests");
      }
      patch.interests = interests.data;
    }

    if (Object.keys(patch).length === 0) {
      return this.toAuthUser(found);
    }

    const [updated] = await this.db
      .update(users)
      .set(patch)
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new UnauthorizedException("User not found");
    }
    return this.toAuthUser(updated);
  }

  async changePassword(
    userId: number,
    input: ChangePasswordDto,
  ): Promise<{ updated: boolean }> {
    const newPassword = input.newPassword ?? "";
    if (newPassword.length < 6) {
      throw new BadRequestException("Password must be at least 6 characters");
    }

    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!found) {
      throw new UnauthorizedException("User not found");
    }

    if (found.passwordHash) {
      const currentPassword = input.currentPassword ?? "";
      if (!currentPassword) {
        throw new BadRequestException("Current password is required");
      }
      const matches = await verifyPassword(currentPassword, found.passwordHash);
      if (!matches) {
        throw new UnauthorizedException("Current password is incorrect");
      }
    }

    const passwordHash = await hashPassword(newPassword);
    await this.db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, userId));

    return { updated: true };
  }

  async listUsers(): Promise<Array<AuthUser & { role: UserRole }>> {
    const rows = await this.db.select().from(users);
    return rows.map((row) => this.toAuthUser(row));
  }

  async forgotPassword(
    input: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    const email = normalizeEmail(input.email ?? "");
    if (!isValidEmail(email)) {
      throw new BadRequestException("Invalid email address");
    }

    if (!this.mailService.isSmtpConfigured()) {
      throw new InternalServerErrorException(
        "Gmail SMTP is not configured on the server",
      );
    }

    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!found) {
      throw new NotFoundException("Email chưa được đăng ký tài khoản");
    }

    const code = generateResetCode();
    const codeHash = hashResetCode(found.id, code);
    const expiresAt = new Date(
      Date.now() + DEFAULT_RESET_CODE_TTL_MINUTES * 60 * 1000,
    );

    // Invalidate any previously issued unused codes for this user
    await this.db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(passwordResetTokens.userId, found.id),
          isNull(passwordResetTokens.usedAt),
        ),
      );

    await this.db.insert(passwordResetTokens).values({
      userId: found.id,
      codeHash,
      expiresAt,
    });

    const result = await this.mailService.sendPasswordResetCode({
      to: found.email,
      recipientName: found.name,
      code,
      expiresInMinutes: DEFAULT_RESET_CODE_TTL_MINUTES,
      language: input.language === "en" ? "en" : "vi",
    });

    if (!result.delivered) {
      throw new InternalServerErrorException(
        "Failed to send verification email via Gmail SMTP",
      );
    }

    return {
      sent: true,
      expiresInMinutes: DEFAULT_RESET_CODE_TTL_MINUTES,
      delivery: "smtp",
    };
  }

  private async validateActiveResetCode(emailRaw: string, codeRaw: string) {
    const email = normalizeEmail(emailRaw ?? "");
    const code = (codeRaw ?? "").trim();

    if (!isValidEmail(email)) {
      throw new BadRequestException("Invalid email address");
    }
    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException("Verification code must be 6 digits");
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException("Invalid or expired verification code");
    }

    const [latest] = await this.db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.userId, user.id),
          isNull(passwordResetTokens.usedAt),
        ),
      )
      .orderBy(desc(passwordResetTokens.createdAt))
      .limit(1);

    if (!latest || latest.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("Invalid or expired verification code");
    }

    if (latest.attempts >= MAX_RESET_CODE_ATTEMPTS) {
      await this.db
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, latest.id));
      throw new UnauthorizedException(
        "Too many failed attempts. Please request a new code.",
      );
    }

    const expectedHash = hashResetCode(user.id, code);
    if (latest.codeHash !== expectedHash) {
      const nextAttempts = latest.attempts + 1;
      await this.db
        .update(passwordResetTokens)
        .set({
          attempts: nextAttempts,
          ...(nextAttempts >= MAX_RESET_CODE_ATTEMPTS
            ? { usedAt: new Date() }
            : {}),
        })
        .where(eq(passwordResetTokens.id, latest.id));
      throw new UnauthorizedException("Invalid verification code");
    }

    return { user, token: latest };
  }

  async verifyResetCode(
    input: VerifyResetCodeDto,
  ): Promise<{ valid: boolean }> {
    await this.validateActiveResetCode(input.email, input.code);
    return { valid: true };
  }

  async resetPassword(input: ResetPasswordDto): Promise<{ reset: boolean }> {
    const newPassword = input.newPassword ?? "";
    if (newPassword.length < 6) {
      throw new BadRequestException("Password must be at least 6 characters");
    }

    const { user, token } = await this.validateActiveResetCode(
      input.email,
      input.code,
    );

    const passwordHash = await hashPassword(newPassword);

    await this.db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, user.id));

    await this.db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, token.id));

    // Revoke all active refresh tokens after a password reset
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(refreshTokens.userId, user.id), isNull(refreshTokens.revokedAt)),
      );

    return { reset: true };
  }
}
