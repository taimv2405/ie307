import {
  type ClimbFloor,
  type ClimbResponse,
  climbResponseSchema,
  type ClimbWishesResponse,
  climbWishesResponseSchema,
  type HangWishRequest,
  type LeaderboardScope,
  type WeekBoardResponse,
  weekBoardResponseSchema,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";

function put(body: object): RequestInit {
  return {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function fetchClimb(signal?: AbortSignal): Promise<ClimbResponse> {
  return authorizedRequest("/climb", climbResponseSchema, { signal });
}

export function goToFloor(floor: ClimbFloor): Promise<ClimbResponse> {
  return authorizedRequest("/climb/floor", climbResponseSchema, put({ floor }));
}

export function fetchWeek(scope: LeaderboardScope): Promise<WeekBoardResponse> {
  return authorizedRequest(
    `/climb/week?scope=${scope}`,
    weekBoardResponseSchema,
  );
}

export function buildBridge(partnerId: number): Promise<ClimbResponse> {
  return authorizedRequest(
    "/climb/bridge",
    climbResponseSchema,
    put({ partnerId }),
  );
}

export function fetchWishes(): Promise<ClimbWishesResponse> {
  return authorizedRequest("/climb/wishes", climbWishesResponseSchema);
}

export function hangWish(wish: HangWishRequest): Promise<ClimbWishesResponse> {
  return authorizedRequest("/climb/wish", climbWishesResponseSchema, put(wish));
}

export function takeWishDown(): Promise<ClimbWishesResponse> {
  return authorizedRequest("/climb/wish", climbWishesResponseSchema, {
    method: "DELETE",
  });
}

export function reportWish(wishId: number): Promise<ClimbWishesResponse> {
  return authorizedRequest(
    `/climb/wishes/${wishId}/report`,
    climbWishesResponseSchema,
    { method: "POST" },
  );
}
