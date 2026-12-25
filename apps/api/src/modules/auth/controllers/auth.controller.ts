import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  StandardSchemaValidationPipe,
  UnauthorizedException,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator.js";
import { Roles } from "../../../common/decorators/roles.decorator.js";
import { AuthGuard } from "../../../common/guards/auth.guard.js";
import { RolesGuard } from "../../../common/guards/roles.guard.js";
import type {
  AccessTokenPayload,
  AuthUser,
} from "../../../common/types/auth.types.js";
import {
  type AuthResponseDto,
  type ChangePasswordDto,
  changePasswordSchema,
  type ForgotPasswordDto,
  type ForgotPasswordResponseDto,
  forgotPasswordSchema,
  type GoogleLoginDto,
  googleLoginSchema,
  type LoginDto,
  loginSchema,
  type RefreshTokenDto,
  refreshTokenSchema,
  type RegisterDto,
  registerSchema,
  type ResetPasswordDto,
  resetPasswordSchema,
  type UpdateProfileDto,
  updateProfileSchema,
  type VerifyResetCodeDto,
  verifyResetCodeSchema,
} from "../dto/auth.dto.js";
import { AuthService } from "../services/auth.service.js";

@Controller("auth")
@UsePipes(new StandardSchemaValidationPipe())
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register(
    @Body({ schema: registerSchema }) body: RegisterDto,
  ): Promise<AuthResponseDto> {
    return this.authService.register(body);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(
    @Body({ schema: loginSchema }) body: LoginDto,
  ): Promise<AuthResponseDto> {
    return this.authService.login(body);
  }

  @Post("google")
  @HttpCode(HttpStatus.OK)
  loginWithGoogle(
    @Body({ schema: googleLoginSchema }) body: GoogleLoginDto,
  ): Promise<AuthResponseDto> {
    return this.authService.loginWithGoogle(body);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  refresh(
    @Body({ schema: refreshTokenSchema }) body: RefreshTokenDto,
  ): Promise<AuthResponseDto> {
    return this.authService.refresh(body);
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  logout(
    @Body({ schema: refreshTokenSchema }) body: RefreshTokenDto,
  ): Promise<{ revoked: boolean }> {
    return this.authService.logout(body);
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  forgotPassword(
    @Body({ schema: forgotPasswordSchema }) body: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    return this.authService.forgotPassword(body);
  }

  @Post("verify-reset-code")
  @HttpCode(HttpStatus.OK)
  verifyResetCode(
    @Body({ schema: verifyResetCodeSchema }) body: VerifyResetCodeDto,
  ): Promise<{ valid: boolean }> {
    return this.authService.verifyResetCode(body);
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordDto,
  ): Promise<{ reset: boolean }> {
    return this.authService.resetPassword(body);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AccessTokenPayload | undefined): Promise<AuthUser> {
    if (!user) {
      throw new UnauthorizedException("Not authenticated");
    }
    return this.authService.getProfile(user.sub);
  }

  @Patch("me")
  @UseGuards(AuthGuard)
  updateProfile(
    @CurrentUser() user: AccessTokenPayload | undefined,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileDto,
  ): Promise<AuthUser> {
    if (!user) {
      throw new UnauthorizedException("Not authenticated");
    }
    return this.authService.updateProfile(user.sub, body);
  }

  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  changePassword(
    @CurrentUser() user: AccessTokenPayload | undefined,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordDto,
  ): Promise<{ updated: boolean }> {
    if (!user) {
      throw new UnauthorizedException("Not authenticated");
    }
    return this.authService.changePassword(user.sub, body, user.familyId);
  }

  @Get("admin/users")
  @UseGuards(AuthGuard, RolesGuard)
  @Roles("admin")
  listUsers(): Promise<AuthUser[]> {
    return this.authService.listUsers();
  }
}
