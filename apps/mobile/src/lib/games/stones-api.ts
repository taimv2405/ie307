import {
  type AnswerFinalWordRequest,
  type GameState,
  gameStateSchema,
  type OpenColumnRequest,
  type ReadHeardResponse,
  readHeardResponseSchema,
  type TurnStoneRequest,
} from "@ie307/contracts";
import type { z } from "zod";

import { authorizedRequest } from "@/lib/auth/authorized-request";

function send<T>(
  roomId: string,
  action: string,
  schema: z.ZodType<T>,
  body: object,
): Promise<T> {
  return authorizedRequest(
    `/social/rooms/${encodeURIComponent(roomId)}/game/stones/${action}`,
    schema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}

export function turnStone(
  roomId: string,
  request: TurnStoneRequest,
): Promise<GameState> {
  return send(roomId, "turn", gameStateSchema, request);
}

export function openColumn(
  roomId: string,
  request: OpenColumnRequest,
): Promise<GameState> {
  return send(roomId, "open", gameStateSchema, request);
}

export function endStonesTurn(
  roomId: string,
  turn: number,
): Promise<GameState> {
  return send(roomId, "pass", gameStateSchema, { turn });
}

export function continueStones(
  roomId: string,
  turn: number,
): Promise<GameState> {
  return send(roomId, "ready", gameStateSchema, { turn });
}

export function answerFinalWord(
  roomId: string,
  request: AnswerFinalWordRequest,
): Promise<GameState> {
  return send(roomId, "final", gameStateSchema, request);
}

export function readHeard(
  roomId: string,
  candidates: string[],
): Promise<ReadHeardResponse> {
  return send(roomId, "heard", readHeardResponseSchema, { candidates });
}
