import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { verifyAccessToken } from "../../modules/auth/utils/auth.crypto.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing bearer token");
    }
    const token = authHeader.slice(7).trim();
    const secret =
      this.config.get<string>("JWT_ACCESS_SECRET") ??
      this.config.get<string>("JWT_SECRET") ??
      "ie307-dev-jwt-secret";
    const payload = verifyAccessToken(token, secret);
    if (!payload) {
      throw new UnauthorizedException("Invalid or expired access token");
    }
    request.user = payload;
    return true;
  }
}
