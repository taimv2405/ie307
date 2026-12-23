import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { AccessTokenPayload } from "../common/types/auth.types.js";

/** Counts per learner, a whole class may share one address. Needs AuthGuard. */
@Injectable()
export class LearnerThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: { user: AccessTokenPayload }) {
    return Promise.resolve(`learner:${request.user.sub}`);
  }
}
