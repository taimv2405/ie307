import type { KarutaState, KarutaVoice } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { type AudioPlayer, createAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { downloadKarutaClip } from "@/lib/games/karuta-api";
import { ApiError } from "@/lib/api";
import { logger } from "@/lib/logger";

import {
  getRivalVoice,
  hasJapaneseVoice,
  isAppAway,
  sayCall,
  writeCall,
} from "./call-voice";
import { releasePlayer } from "./karuta-sounds";
import { deleteOldTakes, deleteTake } from "./take-file";

const CLIP_STATUS_MS = 40;
const FIRST_RETRY_MS = 1_000;
const MAX_FAILURES = 5;
const VOICE_LAG_MS = 250;

type Clip = { uri: string; player: AudioPlayer };

function useClips(roomId: string, clipIds: string[]) {
  const clipsRef = useRef(new Map<string, Clip | null>());
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());

  const load = useEffectEvent((clipId: string, failures: number) => {
    const clips = clipsRef.current;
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
        if (clipsRef.current !== clips) return;
        logger.error("could not load a karuta recording", error);
        const isRefused = error instanceof ApiError && error.status < 500;
        if (isRefused || failures >= MAX_FAILURES) return;
        const timer = setTimeout(
          () => {
            timersRef.current.delete(timer);
            load(clipId, failures + 1);
          },
          FIRST_RETRY_MS * 2 ** failures,
        );
        timersRef.current.add(timer);
      },
    );
  });
  const key = clipIds.join();
  useEffect(() => {
    const wanted = key ? key.split(",") : [];
    for (const clipId of wanted) {
      if (!clipsRef.current.has(clipId)) load(clipId, 0);
    }
  }, [key]);

  useEffect(() => {
    deleteOldTakes();
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
      for (const clip of clipsRef.current.values()) {
        if (!clip) continue;
        releasePlayer(clip.player);
        deleteTake(clip.uri);
      }
      clipsRef.current = new Map();
    };
  }, []);

  return (clipId: string | null) =>
    (clipId && clipsRef.current.get(clipId)?.player) || null;
}

export function useCallVoice(
  roomId: string,
  { call, turn, clipIds }: KarutaState,
  rivalId: number,
  isWritten: boolean,
  isAnswered: boolean,
) {
  const startedAt = useSharedValue(0);
  const voiceRef = useRef<KarutaVoice>("machine");
  const [written, setWritten] = useState<{
    turn: number;
    text: string;
  } | null>(null);
  const [soundTurn, setSoundTurn] = useState(0);
  const [visit, setVisit] = useState(0);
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
    if (!call || isAnswered) return;
    startedAt.set(0);
    const write = () => {
      const now = Date.now();
      voiceRef.current = "text";
      startedAt.set(now);
      onStop(writeCall(call, now, (text) => setWritten({ turn, text })));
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
    if (!isCalling || isAppAway()) return;
    let stop = () => {};
    begin((next) => {
      stop = next;
    });
    return () => stop();
  }, [isCalling, turn, visit]);

  useEffect(() => {
    let wasAway = isAppAway();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "background") {
        wasAway = true;
        void Speech.stop();
      }
      if (next === "background" || (next === "active" && wasAway)) {
        setVisit((count) => count + 1);
      }
      if (next === "active") wasAway = false;
    });
    return () => {
      subscription.remove();
      void Speech.stop();
    };
  }, []);

  const isSounding = isCalling && soundTurn === turn;
  const isFollowing = isSounding && isWritten;
  const follow = useEffectEvent(() =>
    call && voiceRef.current !== "text"
      ? writeCall(call, startedAt.get() + VOICE_LAG_MS, (text) =>
          setWritten({ turn, text }),
        )
      : undefined,
  );
  useEffect(() => {
    if (isFollowing) return follow();
  }, [isFollowing, turn]);

  const isTextShown = isCalling && (isWritten || !isSounding);
  return {
    startedAt,
    voiceRef,
    isSounding,
    writtenText: isTextShown && written?.turn === turn ? written.text : null,
  };
}
