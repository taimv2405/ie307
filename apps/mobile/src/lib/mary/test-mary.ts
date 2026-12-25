import type { MaryMe, MaryPartner, MaryState } from "@ie307/contracts";

const MAP: MaryMe["map"] = [
  { ring: 1, places: toPlaces("kitchen", "bath", "closet", "window") },
  { ring: 2, places: toPlaces("stairs", "elevator", "roof", "garden") },
  { ring: 3, places: toPlaces("bridge", "store", "crossing", "busStop") },
  { ring: 4, places: toPlaces("policeBox", "hospital", "park", "school") },
  { ring: 5, places: toPlaces("airport", "station", "harbor", "zoo") },
];

function toPlaces(...ids: MaryMe["map"][number]["places"][number]["id"][]) {
  return ids.map((id) => ({ id, isKnown: false }));
}

type Changes = Partial<Omit<MaryState, "me" | "partner">> & {
  me?: Partial<MaryMe>;
  partner?: Partial<MaryPartner>;
};

export function toTestMary({
  me,
  partner,
  ...changes
}: Changes = {}): MaryState {
  const side = {
    level: "N5",
    haunting: "ghost",
    distance: 5,
    score: 0,
    hasRescue: true,
    isCaught: false,
    map: MAP,
    calls: [],
  } as const satisfies Partial<MaryMe>;
  return {
    id: "game",
    roomId: "room",
    pace: "live",
    revision: 1,
    status: "playing",
    invitedById: 1,
    round: 1,
    phase: "placing",
    endsInMs: 60_000,
    phaseMs: 75_000,
    winnerId: null,
    endReason: null,
    ...changes,
    me: {
      ...side,
      id: 1,
      hand: null,
      placed: null,
      call: null,
      look: null,
      seenRound: 0,
      hasSeenEnd: false,
      ...me,
    },
    partner: { ...side, id: 2, isReady: false, look: null, ...partner },
  };
}

export const TEST_RECORD = {
  round: 1,
  placeId: "airport",
  answerId: "airport",
  isRight: true,
  isRecording: false,
  look: null,
} as const satisfies MaryMe["calls"][number];
