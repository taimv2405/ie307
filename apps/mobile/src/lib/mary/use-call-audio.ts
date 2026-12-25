import type { MaryState } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api";

import { fetchCallAudio, fetchLine } from "./mary-api";
import { hasJapaneseVoice, type MaryVoice } from "./mary-sounds";
import { saveCallAudio } from "./save-call-audio";

export type CallAudio = {
  voice: MaryVoice | null;
  backgroundUri: string | null;
  writtenLine: string | null;
};

async function load(game: MaryState): Promise<CallAudio> {
  const name = `mary-${game.id}-${game.round}`;
  const [voice, backgroundUri] = await Promise.all([
    game.me.call?.isRecording
      ? fetchCallAudio(game, "recording").then(async (response) => ({
          kind: "recording" as const,
          uri: await saveCallAudio(`${name}-voice`, response),
        }))
      : fetchLine(game).then(async ({ text, reading }) =>
          (await hasJapaneseVoice())
            ? { kind: "machine" as const, text }
            : { kind: "written" as const, reading },
        ),
    fetchCallAudio(game, "background").then((response) =>
      saveCallAudio(`${name}-place`, response),
    ),
  ]);
  return voice.kind === "written"
    ? { voice: null, backgroundUri, writtenLine: voice.reading }
    : { voice, backgroundUri, writtenLine: null };
}

export function useCallAudio(game: MaryState) {
  return useQuery({
    queryKey: ["maryCall", game.id, game.round, game.me.haunting],
    queryFn: () => load(game),
    staleTime: Infinity,
    gcTime: 0,
    retry: (count, error) =>
      count < 3 && !(error instanceof ApiError && error.status < 500),
  });
}
