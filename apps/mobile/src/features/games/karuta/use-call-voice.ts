import type { KarutaState, KarutaVoice } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { type AudioPlayer, createAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { downloadKarutaClip } from "@/lib/games/karuta-api";
import { logger } from "@/lib/logger";

import {
  getRivalVoice,
  hasJapaneseVoice,
  sayCall,
  writeCall,
} from "./call-voice";
import { releasePlayer } from "./karuta-sounds";
import { deleteTake } from "./take-file";

const CLIP_STATUS_MS = 40;

type Clip = { uri: string; player: AudioPlayer };

function useClips(roomId: string, clipIds: string[]) {
  const clipsRef = useRef(new Map<string, Clip | null>());

  const load = useEffectEvent((clipId: string) => {
    const clips = clipsRef.current;
    if (clips.has(clipId)) return;
    clips.set(clipId, null);
    downloadKarutaClip(roomId, clipId).then(
      (uri) => {
        if (clipsRef.current !== clips) {
          deleteTake(uri);
          return;
        }
        const player = createAudioPlayer(uri, {
          updateInterval: CLIP_STATUS_MS,
        });
        clips.set(clipId, { uri, player });
      },
      (error: unknown) => {
        clips.delete(clipId);
        logger.error("could not load a karuta recording", error);
      },
    );
  });
  const key = clipIds.join();
  useEffect(() => {
    if (key) key.split(",").forEach((clipId) => load(clipId));
  }, [key]);

  useEffect(
    () => () => {
      for (const clip of clipsRef.current.values()) {
        if (!clip) continue;
        releasePlayer(clip.player);
        deleteTake(clip.uri);
      }
      clipsRef.current = new Map();
    },
    [],
  );

  return (clipId: string | null) =>
    (clipId && clipsRef.current.get(clipId)?.player) || null;
}

export function useCallVoice(
  roomId: string,
  { call, turn, clipIds }: KarutaState,
  rivalId: number,
  isWritten: boolean,
) {
  const startedAt = useSharedValue(0);
  const voiceRef = useRef<KarutaVoice>("machine");
  const [written, setWritten] = useState<{
    turn: number;
    text: string;
  } | null>(null);
  const [soundTurn, setSoundTurn] = useState(0);
  const getClip = useClips(roomId, clipIds);
  const { data: machine } = useQuery({
    queryKey: ["karutaVoice", rivalId],
    queryFn: async () => ({
      isThere: await hasJapaneseVoice(),
      rival: await getRivalVoice(rivalId),
    }),
    networkMode: "always",
    staleTime: Infinity,
  });

  const begin = useEffectEvent((onStop: (stop: () => void) => void) => {
    if (!call) return;
    const write = () => {
      voiceRef.current = "text";
      startedAt.set(Date.now());
      setWritten({ turn, text: "" });
      onStop(writeCall(call, (text) => setWritten({ turn, text })));
    };
    if (isWritten || machine?.isThere === false) {
      write();
      return;
    }
    onStop(
      sayCall({
        call,
        machine: machine?.rival ?? { voice: undefined, pitch: 1 },
        clip: getClip(call.clipId),
        onStart: (at, voice) => {
          voiceRef.current = voice;
          startedAt.set(at);
          setSoundTurn(turn);
        },
        onFail: write,
      }),
    );
  });

  const isCalling = call !== null;
  useEffect(() => {
    startedAt.set(0);
    if (!isCalling || AppState.currentState === "background") return;
    let stop = () => {};
    begin((next) => {
      stop = next;
    });
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") stop();
    });
    return () => {
      subscription.remove();
      stop();
    };
  }, [isCalling, turn, startedAt]);

  useEffect(() => () => void Speech.stop(), []);

  const isSounding = isCalling && soundTurn === turn;
  const typed = written?.turn === turn ? written.text : null;
  return {
    startedAt,
    voiceRef,
    isSounding,
    writtenText:
      call && isSounding && isWritten
        ? (call.lead?.text ?? "") + call.text
        : isCalling
          ? typed
          : null,
  };
}
