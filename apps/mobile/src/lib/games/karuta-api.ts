import {
  type ActivityPhrase,
  activityPhraseSchema,
  type GameState,
  gameStateSchema,
  type KarutaCheckRequest,
  type KarutaCheckResponse,
  karutaCheckResponseSchema,
  type KarutaKeepRequest,
  type KarutaReadyRequest,
  type KarutaSendRequest,
  type KarutaTouchRequest,
} from "@ie307/contracts";
import type { z } from "zod";

import { ApiError } from "@/lib/api";
import { authorizedFetch } from "@/lib/auth/auth-api";
import { authorizedRequest } from "@/lib/auth/authorized-request";
import { saveDownload } from "@/lib/files/save-download";
import { readForUpload } from "@/lib/voice/upload-file";

const getPath = (roomId: string, action: string) =>
  `/social/rooms/${encodeURIComponent(roomId)}/game/karuta/${action}`;

function send<T>(
  roomId: string,
  action: string,
  schema: z.ZodType<T>,
  body: object,
): Promise<T> {
  return authorizedRequest(getPath(roomId, action), schema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getReadyInKaruta(
  roomId: string,
  phase: KarutaReadyRequest["phase"],
): Promise<GameState> {
  return send(roomId, "ready", gameStateSchema, { phase });
}

export function checkKarutaTake(
  roomId: string,
  request: KarutaCheckRequest,
): Promise<KarutaCheckResponse> {
  return send(roomId, "check", karutaCheckResponseSchema, request);
}

export async function uploadKarutaTake(
  roomId: string,
  { pairId, heard }: KarutaCheckRequest,
  uri: string,
): Promise<KarutaCheckResponse> {
  const body = new FormData();
  body.append("audio", await readForUpload(uri), "take.wav");
  body.append("pairId", pairId);
  body.append("heard", JSON.stringify(heard));
  return authorizedRequest(getPath(roomId, "take"), karutaCheckResponseSchema, {
    method: "POST",
    body,
  });
}

export async function downloadKarutaClip(
  roomId: string,
  clipId: string,
): Promise<string> {
  const path = getPath(roomId, `clips/${encodeURIComponent(clipId)}`);
  const response = await authorizedFetch(path);
  if (!response.ok) {
    throw new ApiError(response.status, `GET ${path} failed`);
  }
  return saveDownload(`karuta-${clipId}`, response);
}

export function touchKarutaCard(
  roomId: string,
  request: KarutaTouchRequest,
): Promise<GameState> {
  return send(roomId, "touch", gameStateSchema, request);
}

export function sendKarutaCard(
  roomId: string,
  request: KarutaSendRequest,
): Promise<GameState> {
  return send(roomId, "send", gameStateSchema, request);
}

export function keepKarutaPair(
  roomId: string,
  request: KarutaKeepRequest,
): Promise<ActivityPhrase> {
  return send(roomId, "keep", activityPhraseSchema, request);
}
