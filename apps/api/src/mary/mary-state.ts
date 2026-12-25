import {
  MARY_LISTENS,
  type MaryCallRecord,
  type MaryMap,
  type MaryState,
} from "@ie307/contracts";
import {
  getCall,
  getOpenCall,
  getOther,
  getSide,
  isLooking,
  type MaryMatch,
  type MarySide,
} from "./mary-match.js";

export type MaryGameRow = {
  id: string;
  roomId: string;
  invitedById: number;
  revision: number;
  match: MaryMatch;
};

function toMap(side: MarySide): MaryMap {
  return side.rings.map((places, index) => ({
    ring: index + 1,
    places: places.map((id) => ({
      id,
      isKnown: side.knownIds.includes(id),
    })),
  }));
}

function toRecords(side: MarySide): MaryCallRecord[] {
  return side.calls
    .filter(({ isAnswered }) => isAnswered)
    .map(({ round, placeId, answerId, isRight, isRecording }) => ({
      round,
      placeId,
      answerId,
      isRight,
      isRecording,
      look: side.look?.round === round ? side.look.status : null,
    }));
}

function toShared(side: MarySide) {
  return {
    id: side.playerId,
    level: side.level,
    haunting: side.haunting,
    distance: side.distance,
    score: side.score,
    hasRescue: side.hasRescue,
    isCaught: side.isCaught,
    map: toMap(side),
    calls: toRecords(side),
  };
}

function isReady(match: MaryMatch, side: MarySide): boolean {
  if (match.phase === "placing") {
    return Boolean(getCall(getOther(match, side.playerId), match.round));
  }
  if (match.phase === "answering") {
    return getOpenCall(match, side.playerId) === null;
  }
  if (match.phase === "looking") return !isLooking(match, side);
  return (
    match.phase === "result" && (side.isBot || side.seenRound >= match.round)
  );
}

export function toMaryState(
  { id, roomId, invitedById, revision, match }: MaryGameRow,
  viewerId: number,
  now: number,
): MaryState {
  const me = getSide(match, viewerId);
  const partner = getOther(match, viewerId);
  const getLeft = (at: number | null) =>
    at === null ? null : Math.max(0, at - now);

  const isPlacing = match.status === "playing" && match.phase === "placing";
  const placed = getCall(partner, match.round);
  const call = getOpenCall(match, viewerId);
  const look = me.look?.round === match.round ? me.look : null;
  const isOpen = look !== null && isLooking(match, me);

  return {
    id,
    roomId,
    pace: match.pace,
    revision,
    status: match.status,
    invitedById,
    round: match.round,
    phase: match.phase,
    endsInMs: getLeft(match.deadline),
    phaseMs: match.phaseMs,
    me: {
      ...toShared(me),
      hand: isPlacing && !placed ? partner.offeredIds : null,
      placed: placed
        ? { placeId: placed.placeId, isRecording: placed.isRecording }
        : null,
      call: call && {
        candidateIds: me.offeredIds,
        isRecording: call.isRecording,
        listensLeft: MARY_LISTENS - call.listens,
      },
      look: look && {
        status: look.status,
        angle: look.status === "searching" ? look.angle : null,
        endsInMs: isOpen ? getLeft(look.closesAt) : null,
      },
      seenRound: me.seenRound,
      hasSeenEnd: me.hasSeenEnd,
    },
    partner: {
      ...toShared(partner),
      isReady: isReady(match, partner),
      look: partner.look?.round === match.round ? partner.look.status : null,
    },
    winnerId: match.winnerId,
    endReason: match.endReason,
  };
}
