import { Module } from "@nestjs/common";
import { AuthGuard } from "../../common/guards/auth.guard.js";
import { RolesGuard } from "../../common/guards/roles.guard.js";
import { MailService } from "../../common/services/mail.service.js";
import { AuthController } from "./controllers/auth.controller.js";
import { AuthService } from "./services/auth.service.js";

@Module({
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, RolesGuard, MailService],
  exports: [AuthService, AuthGuard, RolesGuard, MailService],
})
export class AuthModule {}
