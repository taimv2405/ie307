import { Module } from "@nestjs/common";
import { SocialModule } from "../social/social.module.js";
import { AccountController } from "./account.controller.js";
import { AccountService } from "./account.service.js";

@Module({
  imports: [SocialModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
