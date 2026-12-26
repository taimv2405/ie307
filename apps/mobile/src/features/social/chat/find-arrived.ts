import type { ChatMessage } from "@ie307/contracts";

import type { Outgoing } from "./use-outbox";

function isSame({ body, voice, photo }: Outgoing, message: ChatMessage) {
  if (photo) {
    return message.kind === "image";
  }
  if (voice) {
    return (
      message.voice?.durationMs === voice.durationMs &&
      message.voice.levels.join() === voice.levels.join()
    );
  }
  return (
    message.kind === (body.kind ?? "text") &&
    message.content === body.content &&
    message.mediaId === (body.mediaId ?? null)
  );
}

/**
 * The socket often delivers a message before its own request has finished.
 * Finds those, by the key they were sent with; no message counts twice.
 */
export function findArrived(
  outgoing: Outgoing[],
  messages: ChatMessage[],
  myUserId: number,
): Map<string, ChatMessage> {
  const arrived = new Map<string, ChatMessage>();
  const taken = new Set<number>();
  // One that failed has most likely not arrived, so it comes last.
  const byLikelihood = [...outgoing].sort(
    (a, b) => Number(a.failed) - Number(b.failed),
  );
  for (const item of byLikelihood) {
    const message = messages.find(
      (candidate) =>
        candidate.id > item.afterId &&
        candidate.senderId === myUserId &&
        !taken.has(candidate.id) &&
        isSame(item, candidate),
    );
    if (message) {
      taken.add(message.id);
      arrived.set(item.key, message);
    }
  }
  return arrived;
}
