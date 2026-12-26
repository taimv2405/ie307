import type {
  ChatRoomSummary,
  Friendship,
  FriendshipResponse,
  FriendsResponse,
} from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import type { Database } from "../db/relations.js";
import { PushService } from "../notifications/push.service.js";
import { isBlockedBetween } from "./blocks.js";
import { toFriendNotification } from "./friend-notification.js";
import {
  getFriendLists,
  getFriendship,
  removeFriend,
  requestFriend,
} from "./friendships.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

/** Simulated learners say yes after a moment, like someone reading it. */
const VIRTUAL_ANSWER_MS = 1_500;

@Injectable()
export class FriendsService implements OnModuleDestroy {
  private readonly logger = new Logger(FriendsService.name);
  private readonly answerTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly pushService: PushService,
    private readonly socialService: SocialService,
  ) {}

  onModuleDestroy() {
    for (const timer of this.answerTimers) clearTimeout(timer);
    this.answerTimers.clear();
  }

  async getFriends(userId: number): Promise<FriendsResponse> {
    const { friendIds, requesterIds, sentIds } = await getFriendLists(
      this.db,
      userId,
    );
    const [friends, requests] = await Promise.all([
      this.socialService.getChatPartners(friendIds),
      this.socialService.getChatPartners(requesterIds),
    ]);
    return {
      friends: friends.sort(
        (a, b) =>
          Number(b.isOnline) - Number(a.isOnline) ||
          a.name.localeCompare(b.name),
      ),
      requests,
      sentIds,
    };
  }

  /** Asks someone to be friends, or accepts when they already asked. */
  async addFriend(
    userId: number,
    otherId: number,
  ): Promise<FriendshipResponse> {
    if (userId === otherId) {
      throw new BadRequestException("You cannot be your own friend");
    }
    const [other] = await this.socialService.getChatPartners([otherId]);
    if (!other || (await isBlockedBetween(this.db, userId, otherId))) {
      throw new NotFoundException("Learner not found");
    }

    const news = await requestFriend(this.db, userId, otherId);
    if (news) await this.tell(otherId, userId, news);
    if (news === "received" && this.socialService.isVirtualPartner(otherId)) {
      this.scheduleVirtualAnswer(otherId, userId);
    }
    return { friendship: await getFriendship(this.db, userId, otherId) };
  }

  async removeFriend(
    userId: number,
    otherId: number,
  ): Promise<FriendshipResponse> {
    const changed = await removeFriend(this.db, userId, otherId);
    if (changed) await this.tell(otherId, userId, "none");
    return { friendship: "none" };
  }

  /** Friends can write to each other without being matched again. */
  async openChat(userId: number, friendId: number): Promise<ChatRoomSummary> {
    if ((await getFriendship(this.db, userId, friendId)) !== "friends") {
      throw new ForbiddenException("Only friends can start a chat");
    }
    return this.socialService.openRoomWith(userId, friendId);
  }

  private async tell(userId: number, aboutId: number, friendship: Friendship) {
    const [partner] = await this.socialService.getChatPartners([aboutId]);
    if (!partner) return;
    this.hub.sendToUser(userId, { type: "friend", partner, friendship });
    if (
      (friendship === "received" || friendship === "friends") &&
      !this.hub.isUserLooking(userId)
    ) {
      void this.pushService.send(
        userId,
        toFriendNotification(partner.name, friendship),
      );
    }
  }

  private scheduleVirtualAnswer(virtualId: number, learnerId: number) {
    const timer = setTimeout(() => {
      this.answerTimers.delete(timer);
      this.answerAsVirtual(virtualId, learnerId).catch((error: unknown) =>
        this.logger.warn(`Could not answer a request: ${String(error)}`),
      );
    }, VIRTUAL_ANSWER_MS);
    this.answerTimers.add(timer);
  }

  private async answerAsVirtual(virtualId: number, learnerId: number) {
    // The learner can have taken the request back by now.
    if ((await getFriendship(this.db, virtualId, learnerId)) !== "received") {
      return;
    }
    await this.addFriend(virtualId, learnerId);
  }
}
