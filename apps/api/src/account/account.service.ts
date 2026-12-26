import type { DeleteAccountRequest } from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { eq } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { verifyPassword } from "../modules/auth/utils/auth.crypto.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";

@Injectable()
export class AccountService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly socialService: SocialService,
    private readonly hub: SocialRealtimeHub,
  ) {}

  /** For good. Everything that belongs to the account goes with its row. */
  async deleteAccount(userId: number, { password }: DeleteAccountRequest) {
    const [found] = await this.db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId));
    if (!found) throw new NotFoundException("Account not found");

    if (found.passwordHash) {
      if (!password) throw new BadRequestException("Password is required");
      // Not 401, which the app takes for an expired session.
      if (!(await verifyPassword(password, found.passwordHash))) {
        throw new ForbiddenException("Password is incorrect");
      }
    }

    await this.socialService.leaveEverything(userId);
    await this.db.delete(users).where(eq(users.id, userId));
    this.hub.disconnectUser(userId);
    return { ok: true };
  }
}
