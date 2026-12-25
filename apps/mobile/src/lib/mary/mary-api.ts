import {
  type AnswerMaryInviteRequest,
  type InviteToMaryRequest,
  type MaryGamesResponse,
  maryGamesResponseSchema,
  type MaryHaunting,
  type MaryLineResponse,
  maryLineResponseSchema,
  type MaryPlaceId,
  type MaryState,
  maryStateSchema,
  type RoomMaryResponse,
  roomMaryResponseSchema,
} from "@ie307/contracts";

import { ApiError } from "@/lib/api";
import { authorizedFetch } from "@/lib/auth/auth-api";
import { authorizedRequest } from "@/lib/auth/authorized-request";
import { readForUpload } from "@/lib/voice/upload-file";

import { devLog } from "./dev-log";

export type MaryAt = Pick<MaryState, "id" | "roomId" | "round">;
export type WhisperTake = { uri: string; durationMs: number; heard: string[] };

function getPath(roomId: string, action = "") {
  return `/social/rooms/${encodeURIComponent(roomId)}/mary${action}`;
}

function send(
  roomId: string,
  action: string,
  body: object = {},
  method = "POST",
): Promise<MaryState> {
  return authorizedRequest(getPath(roomId, action), maryStateSchema, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const toBody = ({ id, round }: MaryAt) => ({ gameId: id, round });

export function fetchMaryGames(): Promise<MaryGamesResponse> {
  return authorizedRequest("/social/mary", maryGamesResponseSchema);
}

export function fetchRoomMary(roomId: string): Promise<RoomMaryResponse> {
  return authorizedRequest(getPath(roomId), roomMaryResponseSchema);
}

export function inviteToMary(roomId: string, body: InviteToMaryRequest) {
  return send(roomId, "/invite", body);
}

export function answerMaryInvite(
  roomId: string,
  answer: AnswerMaryInviteRequest,
) {
  return send(roomId, "/answer", answer);
}

export function leaveMary(roomId: string) {
  return send(roomId, "/leave");
}

export function chooseHaunting(roomId: string, haunting: MaryHaunting) {
  return send(roomId, "/haunting", { haunting }, "PUT");
}

export function placeMary(at: MaryAt, placeId: MaryPlaceId) {
  return send(at.roomId, "/place", { ...toBody(at), placeId });
}

export async function sendWhisper(
  at: MaryAt,
  placeId: MaryPlaceId,
  { uri, durationMs, heard }: WhisperTake,
): Promise<MaryState> {
  const body = new FormData();
  body.append("audio", await readForUpload(uri), "whisper.wav");
  body.append("gameId", at.id);
  body.append("round", String(at.round));
  body.append("placeId", placeId);
  body.append("durationMs", String(durationMs));
  body.append("heard", heard.join("\n"));
  devLog("whisper", "send", { placeId, durationMs, heard });
  return authorizedRequest(getPath(at.roomId, "/whisper"), maryStateSchema, {
    method: "POST",
    body,
  });
}

export function takeListen(at: MaryAt) {
  return send(at.roomId, "/listen", toBody(at));
}

export function guessPlace(at: MaryAt, placeId: MaryPlaceId) {
  return send(at.roomId, "/guess", { ...toBody(at), placeId });
}

export function openLook(at: MaryAt) {
  return send(at.roomId, "/look/open", toBody(at));
}

export function closeLook(at: MaryAt, heading: number | null) {
  return send(at.roomId, "/look/close", { ...toBody(at), heading });
}

export function markMarySeen(at: MaryAt, isEnd: boolean) {
  return send(at.roomId, "/seen", { ...toBody(at), isEnd });
}

function getCallPath({ id, roomId, round }: MaryAt, part: string) {
  return getPath(roomId, `/${id}/calls/${round}/${part}`);
}

export function fetchLine(at: MaryAt): Promise<MaryLineResponse> {
  return authorizedRequest(getCallPath(at, "line"), maryLineResponseSchema);
}

export async function fetchCallAudio(
  at: MaryAt,
  part: "recording" | "background",
): Promise<Response> {
  const path = getCallPath(at, part);
  const response = await authorizedFetch(path);
  if (!response.ok) {
    throw new ApiError(response.status, `GET ${path} failed`);
  }
  return response;
}
