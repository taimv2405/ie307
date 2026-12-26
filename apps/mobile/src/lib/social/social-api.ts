import {
  type ChatMessage,
  chatMessageSchema,
  type ChatReaction,
  chatReactionSchema,
  type ChatRoomDetailResponse,
  chatRoomDetailResponseSchema,
  type ChatRoomsResponse,
  chatRoomsResponseSchema,
  type ChatRoomSummary,
  chatRoomSummarySchema,
  type FriendshipResponse,
  friendshipResponseSchema,
  type FriendsResponse,
  friendsResponseSchema,
  type LeaderboardResponse,
  leaderboardResponseSchema,
  type LeaderboardScope,
  type LearnerProfileResponse,
  learnerProfileResponseSchema,
  type LikeProfileRequest,
  type MatchOfferAnswer,
  type MatchPreviewResponse,
  matchPreviewResponseSchema,
  type MatchRequest,
  type MatchStatusResponse,
  matchStatusResponseSchema,
  type ProfileLikes,
  profileLikesSchema,
  type SendChatMessageRequest,
  type VoiceClip,
  type StampBookResponse,
  stampBookResponseSchema,
} from "@ie307/contracts";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { authorizedFetch } from "@/lib/auth/auth-api";
import { saveDownload } from "@/lib/files/save-download";
import { readForUpload } from "@/lib/voice/upload-file";

const topicResponseSchema = z.object({
  topicPromptJp: z.string(),
  topicPromptVi: z.string(),
  topicPromptEn: z.string(),
});

const okResponseSchema = z.object({ ok: z.boolean() });

async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit,
): Promise<z.output<T>> {
  const response = await authorizedFetch(path, init);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `${init?.method ?? "GET"} ${path} failed with ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}

export function fetchLeaderboard(
  scope: LeaderboardScope = "world",
): Promise<LeaderboardResponse> {
  return request(
    `/social/leaderboard?scope=${encodeURIComponent(scope)}`,
    leaderboardResponseSchema,
  );
}

export function fetchLearnerProfile(
  userId: number,
): Promise<LearnerProfileResponse> {
  return request(
    `/social/users/${encodeURIComponent(String(userId))}/profile`,
    learnerProfileResponseSchema,
  );
}

export function fetchStampBook(): Promise<StampBookResponse> {
  return request("/social/stamps", stampBookResponseSchema);
}

export function likeProfile(
  userId: number,
  body: LikeProfileRequest,
): Promise<ProfileLikes> {
  return request(`/social/users/${userId}/like`, profileLikesSchema, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function fetchFriends(): Promise<FriendsResponse> {
  return request("/social/friends", friendsResponseSchema);
}

/** Asks someone, or accepts when they already asked. */
export function addFriend(userId: number): Promise<FriendshipResponse> {
  return request(`/social/friends/${userId}`, friendshipResponseSchema, {
    method: "PUT",
  });
}

/** Ends a friendship, takes a request back, or turns one down. */
export function removeFriend(userId: number): Promise<FriendshipResponse> {
  return request(`/social/friends/${userId}`, friendshipResponseSchema, {
    method: "DELETE",
  });
}

export function openFriendChat(userId: number): Promise<ChatRoomSummary> {
  return request(`/social/friends/${userId}/chat`, chatRoomSummarySchema, {
    method: "POST",
  });
}

export function fetchMatchStatus(): Promise<MatchStatusResponse> {
  return request("/social/match", matchStatusResponseSchema);
}

export function previewMatch(
  body: MatchRequest,
): Promise<MatchPreviewResponse> {
  return request("/social/match/preview", matchPreviewResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function joinMatchQueue(
  body: MatchRequest,
): Promise<MatchStatusResponse> {
  return request("/social/match/join", matchStatusResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function answerMatchOffer(
  body: MatchOfferAnswer,
): Promise<MatchStatusResponse> {
  return request("/social/match/offer", matchStatusResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function leaveMatchQueue(): Promise<MatchStatusResponse> {
  return request("/social/match/leave", matchStatusResponseSchema, {
    method: "POST",
  });
}

export function fetchChatRooms(): Promise<ChatRoomsResponse> {
  return request("/social/rooms", chatRoomsResponseSchema);
}

export function fetchChatRoomDetail(
  roomId: string,
): Promise<ChatRoomDetailResponse> {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}`,
    chatRoomDetailResponseSchema,
  );
}

export function sendChatMessage(
  roomId: string,
  body: SendChatMessageRequest,
): Promise<ChatMessage> {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/messages`,
    chatMessageSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}

export type OutgoingVoice = VoiceClip & {
  uri: string;
  replyToMessageId: number | null;
};

export async function sendVoiceMessage(
  roomId: string,
  { uri, durationMs, levels, replyToMessageId }: OutgoingVoice,
): Promise<ChatMessage> {
  const body = new FormData();
  body.append("audio", await readForUpload(uri), "voice");
  body.append("durationMs", String(durationMs));
  body.append("levels", levels.join(","));
  if (replyToMessageId !== null) {
    body.append("replyToMessageId", String(replyToMessageId));
  }
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/voice`,
    chatMessageSchema,
    { method: "POST", body },
  );
}

export type OutgoingPhoto = {
  uri: string;
  width: number;
  height: number;
  replyToMessageId: number | null;
};

export async function sendPhotoMessage(
  roomId: string,
  { uri, replyToMessageId }: OutgoingPhoto,
): Promise<ChatMessage> {
  const body = new FormData();
  body.append("image", await readForUpload(uri), "photo");
  if (replyToMessageId !== null) {
    body.append("replyToMessageId", String(replyToMessageId));
  }
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/image`,
    chatMessageSchema,
    { method: "POST", body },
  );
}

const downloads = new Map<string, Promise<string>>();

/** Downloads the file of a message once and returns its address. */
function downloadFile(
  roomId: string,
  messageId: number,
  file: "voice" | "image",
): Promise<string> {
  const name = `${file}-${messageId}`;
  const started = downloads.get(name);
  if (started) return started;

  const path = `/social/rooms/${encodeURIComponent(roomId)}/messages/${messageId}/${file}`;
  const download = authorizedFetch(path).then((response) => {
    if (!response.ok) {
      throw new ApiError(response.status, `GET ${path} failed`);
    }
    return saveDownload(name, response);
  });
  downloads.set(name, download);
  download.catch(() => downloads.delete(name));
  return download;
}

export function loadVoice(roomId: string, messageId: number) {
  return downloadFile(roomId, messageId, "voice");
}

export function loadPhoto(roomId: string, messageId: number) {
  return downloadFile(roomId, messageId, "image");
}

export function reactToMessage(
  roomId: string,
  messageId: number,
  emoji: string | null,
): Promise<ChatReaction[]> {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/messages/${messageId}/reaction`,
    z.array(chatReactionSchema),
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    },
  );
}

export function markRoomRead(roomId: string) {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/read`,
    okResponseSchema,
    { method: "POST" },
  );
}

export function rotateRoomTopic(roomId: string) {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/topic`,
    topicResponseSchema,
    { method: "POST" },
  );
}

export function closeChatRoom(roomId: string) {
  return request(
    `/social/rooms/${encodeURIComponent(roomId)}/close`,
    okResponseSchema,
    { method: "POST" },
  );
}
