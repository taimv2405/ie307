import { BadRequestException } from "@nestjs/common";

export function toUserId(raw: string): number {
  const userId = Number(raw);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new BadRequestException("Invalid user id");
  }
  return userId;
}
