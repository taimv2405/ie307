import type { FeedbackRequest } from "@ie307/contracts";
import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { desc } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { feedback } from "../db/schema.js";

const MAX_LISTED = 100;

@Injectable()
export class FeedbackService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async save(userId: number, request: FeedbackRequest) {
    await this.db.insert(feedback).values({ userId, ...request });
    return { ok: true };
  }

  /** For the team, newest first. */
  list() {
    return this.db
      .select()
      .from(feedback)
      .orderBy(desc(feedback.id))
      .limit(MAX_LISTED);
  }
}
