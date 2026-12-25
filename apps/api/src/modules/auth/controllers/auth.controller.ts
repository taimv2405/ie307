import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator.js";
import { Roles } from "../../../common/decorators/roles.decorator.js";
import { AuthGuard } from "../../../common/guards/auth.guard.js";
import { RolesGuard } from "../../../common/guards/roles.guard.js";
import type {
  AccessTokenPayload,
  AuthUser,
} from "../../../common/types/auth.types.js";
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
import { AuthService } from "../services/auth.service.js";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register(@Body() body: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(body);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() body: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(body);
  }

  @Post("google")
  @HttpCode(HttpStatus.OK)
  loginWithGoogle(@Body() body: GoogleLoginDto): Promise<AuthResponseDto> {
    return this.authService.loginWithGoogle(body);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  refresh(@Body() body: RefreshTokenDto): Promise<AuthResponseDto> {
    return this.authService.refresh(body);
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  logout(@Body() body: RefreshTokenDto): Promise<{ revoked: boolean }> {
    return this.authService.logout(body);
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  forgotPassword(
    @Body() body: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    return this.authService.forgotPassword(body);
  }

  @Post("verify-reset-code")
  @HttpCode(HttpStatus.OK)
  verifyResetCode(
    @Body() body: VerifyResetCodeDto,
  ): Promise<{ valid: boolean }> {
    return this.authService.verifyResetCode(body);
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: ResetPasswordDto): Promise<{ reset: boolean }> {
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
    @Body() body: UpdateProfileDto,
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
    @Body() body: ChangePasswordDto,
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
