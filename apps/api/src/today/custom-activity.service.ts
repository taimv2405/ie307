import { randomUUID } from "node:crypto";
import type { CreateActivityRequest, CreatedActivity } from "@ie307/contracts";
import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import type { Database } from "../db/relations.js";
import { activityPhrases, customActivities } from "../db/schema.js";
import { toActivityPhrase } from "./phrases/activity-phrase.js";
import { ActivityWriterService } from "./writer/activity-writer.service.js";

@Injectable()
export class CustomActivityService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly writer: ActivityWriterService,
  ) {}

  /** Only the learner who typed the activity ever gets to see its phrases. */
  async create(
    userId: number,
    request: CreateActivityRequest,
  ): Promise<CreatedActivity> {
    const { title, emoji, phrases } = await this.writer.write(request);
    const { language } = request;
    const uuid = randomUUID();
    const id = `custom-${uuid}` as const;

    const rows = await this.db.transaction(async (tx) => {
      await tx
        .insert(customActivities)
        .values({ id: uuid, userId, language, title, emoji });
      return tx
        .insert(activityPhrases)
        .values(
          phrases.map((phrase, sortOrder) => ({
            ...phrase,
            id: `${id}:${sortOrder}`,
            activityId: id,
            customActivityId: uuid,
            language,
            sortOrder,
          })),
        )
        .returning();
    });

    return {
      activity: { id, title, emoji },
      phrases: rows.map(toActivityPhrase),
    };
  }
}
