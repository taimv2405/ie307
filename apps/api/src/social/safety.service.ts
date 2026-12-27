import type { BlockedLearnersResponse, ReportRequest } from "@ie307/contracts";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { aliasedTable, desc, eq } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { chatRooms, userReports, users } from "../db/schema.js";
import { getBlockedLearners, unblockLearner } from "./blocks.js";
import { toShownPicture } from "./shown-picture.js";
import { SocialService } from "./social.service.js";

const MAX_LISTED_REPORTS = 100;

@Injectable()
export class SafetyService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly socialService: SocialService,
  ) {}

  async getBlocked(userId: number): Promise<BlockedLearnersResponse> {
    const rows = await getBlockedLearners(this.db, userId);
    return {
      blocked: rows.map(({ id, name, avatarUrl, look, blockedAt }) => ({
        id,
        name,
        ...toShownPicture(avatarUrl, look),
        blockedAt: blockedAt.toISOString(),
      })),
    };
  }

  async block(userId: number, otherId: number) {
    if (userId === otherId) {
      throw new BadRequestException("You cannot block yourself");
    }
    await this.socialService.blockLearner(userId, otherId);
    return this.getBlocked(userId);
  }

  async unblock(userId: number, otherId: number) {
    await unblockLearner(this.db, userId, otherId);
    return this.getBlocked(userId);
  }

  /** Works on someone who is blocked too, as people block first. */
  async report(
    userId: number,
    otherId: number,
    { reason, note, roomId }: ReportRequest,
  ) {
    if (userId === otherId) {
      throw new BadRequestException("You cannot report yourself");
    }
    const exists = await this.db.$count(users, eq(users.id, otherId));
    if (!exists) throw new NotFoundException("Learner not found");

    await this.db.insert(userReports).values({
      reporterId: userId,
      reportedId: otherId,
      reason,
      note: note || null,
      roomId: roomId && (await this.toSharedRoomId(roomId, userId, otherId)),
    });
    return { ok: true };
  }

  /** For the team, newest first. */
  async listReports() {
    const reporter = aliasedTable(users, "reporter");
    return this.db
      .select({
        id: userReports.id,
        reason: userReports.reason,
        note: userReports.note,
        roomId: userReports.roomId,
        createdAt: userReports.createdAt,
        reportedId: userReports.reportedId,
        reportedName: users.name,
        reporterId: userReports.reporterId,
        reporterName: reporter.name,
      })
      .from(userReports)
      .innerJoin(users, eq(users.id, userReports.reportedId))
      .leftJoin(reporter, eq(reporter.id, userReports.reporterId))
      .orderBy(desc(userReports.id))
      .limit(MAX_LISTED_REPORTS);
  }

  private async toSharedRoomId(
    roomId: string,
    userId: number,
    otherId: number,
  ) {
    const [room] = await this.db
      .select({ userAId: chatRooms.userAId, userBId: chatRooms.userBId })
      .from(chatRooms)
      .where(eq(chatRooms.id, roomId));
    const members = room && [room.userAId, room.userBId];
    return members?.includes(userId) && members.includes(otherId)
      ? roomId
      : null;
  }
}
