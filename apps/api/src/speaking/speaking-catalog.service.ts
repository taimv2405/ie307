import {
  speakingGroupsSchema,
  speakingTopicsSchema,
  speakingPhrasesSchema,
} from "@ie307/contracts";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  speakingGroups,
  speakingTopics,
  speakingPhrases,
} from "../db/schema.js";

@Injectable()
export class SpeakingCatalogService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async groups() {
    const rows = await this.db
      .select()
      .from(speakingGroups)
      .orderBy(speakingGroups.sortOrder);
    return speakingGroupsSchema.parse(rows);
  }

  async topics(groupId: string) {
    const group = await this.db.query.speakingGroups.findFirst({
      where: { id: groupId },
    });
    if (!group) throw new NotFoundException("Speaking group not found");
    const rows = await this.db
      .select()
      .from(speakingTopics)
      .where(eq(speakingTopics.groupId, groupId))
      .orderBy(speakingTopics.sortOrder);
    return speakingTopicsSchema.parse(rows);
  }

  async phrases(topicId: string) {
    const topic = await this.db.query.speakingTopics.findFirst({
      where: { id: topicId },
    });
    if (!topic) throw new NotFoundException("Speaking topic not found");
    const rows = await this.db
      .select()
      .from(speakingPhrases)
      .where(
        and(
          eq(speakingPhrases.topicId, topicId),
          eq(speakingPhrases.isActive, true),
        ),
      )
      .orderBy(speakingPhrases.sortOrder);
    return speakingPhrasesSchema.parse(rows);
  }
}
