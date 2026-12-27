import {
  type GameKind,
  type GameState,
  gameStateSchema,
  type HuntPhotoResponse,
  huntPhotoResponseSchema,
  type RallyActRequest,
  type RallyHitRequest,
  type RallyNextRequest,
  type RoomGamesResponse,
  roomGamesResponseSchema,
  type SayWordResponse,
  sayWordResponseSchema,
  type ShiritoriHintResponse,
  shiritoriHintResponseSchema,
} from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";
import { readForUpload } from "@/lib/voice/upload-file";

function getPath(roomId: string, action = "") {
  return `/social/rooms/${encodeURIComponent(roomId)}/game${action}`;
}

function post(body?: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  };
}

export function fetchRoomGames(roomId: string): Promise<RoomGamesResponse> {
  return authorizedRequest(getPath(roomId), roomGamesResponseSchema);
}

export function inviteToGame(
  roomId: string,
  kind: GameKind,
): Promise<GameState> {
  return authorizedRequest(
    getPath(roomId, "/invite"),
    gameStateSchema,
    post({ kind }),
  );
}

/** Declining also takes back an invitation of one's own. */
export function answerGameInvite(
  roomId: string,
  accept: boolean,
): Promise<GameState> {
  return authorizedRequest(
    getPath(roomId, "/answer"),
    gameStateSchema,
    post({ accept }),
  );
}

export function leaveGame(roomId: string): Promise<GameState> {
  return authorizedRequest(getPath(roomId, "/leave"), gameStateSchema, post());
}

export function skipInGame(roomId: string): Promise<GameState> {
  return authorizedRequest(getPath(roomId, "/skip"), gameStateSchema, post());
}

export function sayWord(
  roomId: string,
  candidates: string[],
): Promise<SayWordResponse> {
  return authorizedRequest(
    getPath(roomId, "/word"),
    sayWordResponseSchema,
    post({ candidates }),
  );
}

export function askForHint(roomId: string): Promise<ShiritoriHintResponse> {
  return authorizedRequest(
    getPath(roomId, "/hint"),
    shiritoriHintResponseSchema,
    post(),
  );
}

export function actInRally(
  roomId: string,
  request: RallyActRequest,
): Promise<GameState> {
  return authorizedRequest(
    getPath(roomId, "/rally/act"),
    gameStateSchema,
    post(request),
  );
}

export function hitInRally(
  roomId: string,
  request: RallyHitRequest,
): Promise<GameState> {
  return authorizedRequest(
    getPath(roomId, "/rally/hit"),
    gameStateSchema,
    post(request),
  );
}

export function nextInRally(
  roomId: string,
  request: RallyNextRequest,
): Promise<GameState> {
  return authorizedRequest(
    getPath(roomId, "/rally/next"),
    gameStateSchema,
    post(request),
  );
}

export async function sendHuntPhoto(
  roomId: string,
  round: number,
  uri: string,
): Promise<HuntPhotoResponse> {
  const body = new FormData();
  body.append("photo", await readForUpload(uri), "photo.jpg");
  body.append("round", String(round));
  return authorizedRequest(getPath(roomId, "/photo"), huntPhotoResponseSchema, {
    method: "POST",
    body,
  });
}
