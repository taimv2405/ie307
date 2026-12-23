import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type {
  AccessTokenPayload,
  AuthenticatedRequest,
} from "../types/auth.types.js";

export const CurrentUser = createParamDecorator(
  (
    _data: unknown,
    context: ExecutionContext,
  ): AccessTokenPayload | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
