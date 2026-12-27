import { CITIES, CLIMB_FLOORS, CLIMB_RULES } from "@ie307/contracts";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectDrizzle } from "@nestjs/drizzle";
import { sql } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  cityStamps,
  climbers,
  climbFloors,
  climbPoints,
  users,
} from "../db/schema.js";
import { hashPassword } from "../modules/auth/utils/auth.crypto.js";
import { addDays } from "./climb-calendar.js";
import { collectWords } from "./climb-ledger.js";

export const TEST_ACCOUNT_EMAIL = "mokhoa@example.com";

/**
 * A learner who has cleared every floor and owns everything there is to win,
 * to try things out with. Only made in the embedded database of a developer,
 * and only with a TEST_ACCOUNT_PASSWORD.
 */
@Injectable()
export class TestAccountService implements OnApplicationBootstrap {
  private readonly logger = new Logger(TestAccountService.name);

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const password = this.config.get<string>("TEST_ACCOUNT_PASSWORD")?.trim();
    const url = this.config.getOrThrow<string>("DATABASE_URL").trim();
    if (!password || !url.startsWith("pglite://")) return;
    try {
      await this.unlockEverything(await hashPassword(password));
      this.logger.log(`Everything is unlocked for ${TEST_ACCOUNT_EMAIL}`);
    } catch (error) {
      this.logger.error("Could not prepare the test account", error);
    }
  }

  /** Runs on every start, so that new floors and items are added too. */
  private async unlockEverything(passwordHash: string) {
    const now = new Date();
    // Long ago, to stay out of the ranking of this week.
    const start = addDays(now, -90);

    await this.db.transaction(async (tx) => {
      const [{ userId }] = await tx
        .insert(users)
        .values({
          email: TEST_ACCOUNT_EMAIL,
          name: "Tài khoản thử",
          passwordHash,
          city: "hanoi",
          setUpAt: now,
        })
        .onConflictDoUpdate({ target: users.email, set: { passwordHash } })
        .returning({ userId: users.id });

      await tx
        .insert(climbers)
        .values({ userId, floor: "fuji" })
        .onConflictDoNothing();
      for (const [index, floor] of CLIMB_FLOORS.entries()) {
        const { points } = CLIMB_RULES[floor];
        const at = addDays(start, index);
        await tx
          .insert(climbFloors)
          .values({ userId, floor, points, enteredAt: at, clearedAt: at })
          .onConflictDoUpdate({
            target: [climbFloors.userId, climbFloors.floor],
            set: {
              points: sql`greatest(${climbFloors.points}, ${points})`,
              clearedAt: at,
            },
          });
        await tx
          .insert(climbPoints)
          .values({
            userId,
            key: `test:${floor}`,
            source: "exam",
            points,
            earnedAt: at,
          })
          .onConflictDoNothing();
        await collectWords(tx, userId, { floor, points }, 0);
      }

      await tx
        .insert(cityStamps)
        .values(
          CITIES.map(({ id }) => ({ userId, city: id, stampedAt: start })),
        )
        .onConflictDoNothing();
    });
  }
}
