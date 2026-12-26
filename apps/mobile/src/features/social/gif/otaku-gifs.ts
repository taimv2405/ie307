import { z } from "zod";

import { ApiError } from "@/lib/api";

import type { Gif } from "./gif";

// OtakuGIFs needs no key, but it only hands out one random GIF per request.

const API_URL = "https://api.otakugifs.xyz/gif";
const FILES_URL = "https://cdn.otakugifs.xyz/webps";
/** The service does not tell the size; most of its GIFs are this wide. */
export const OTAKU_ASPECT_RATIO = 1.65;
const REQUESTS = 12;
/** They load slowly, see otaku-queue.ts. */
const MAX_GIFS = 6;

const ID_PATTERN = /^otaku:([a-z]{2,20}):([A-Za-z0-9_-]{4,40})$/;
const FILE_PATTERN = /\/([a-z]+)\/([A-Za-z0-9_-]+)\.webp$/;

/** Only reactions that suit two people who have just met. */
export const GIF_MOODS = {
  hello: { emoji: "👋", reactions: ["wave", "smile"] },
  happy: { emoji: "🎉", reactions: ["happy", "yay", "celebrate", "dance"] },
  laugh: { emoji: "😂", reactions: ["laugh"] },
  praise: { emoji: "👏", reactions: ["clap", "thumbsup", "yes"] },
  care: { emoji: "🤗", reactions: ["hug", "pat", "love"] },
  sad: { emoji: "😢", reactions: ["sad", "cry"] },
  sorry: { emoji: "🙏", reactions: ["sorry", "nervous", "sweat"] },
  wow: { emoji: "😮", reactions: ["surprised", "woah"] },
  confused: { emoji: "🤔", reactions: ["confused", "huh", "shrug"] },
  tired: { emoji: "😴", reactions: ["sleep", "yawn", "tired"] },
} as const;
export type GifMood = keyof typeof GIF_MOODS;

const responseSchema = z.object({ url: z.url() });

async function fetchOne(reaction: string): Promise<Gif | null> {
  const response = await fetch(`${API_URL}?reaction=${reaction}&format=webp`);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `OtakuGIFs failed with ${response.status}`,
    );
  }
  const { url } = responseSchema.parse(await response.json());
  const file = FILE_PATTERN.exec(url);
  if (!file) return null;
  const id = `otaku:${file[1]}:${file[2]}`;
  return { id, title: reaction, url, aspectRatio: OTAKU_ASPECT_RATIO };
}

/** A few different GIFs for one mood. */
export async function fetchMoodGifs(mood: GifMood): Promise<Gif[]> {
  const { reactions } = GIF_MOODS[mood];
  const answers = await Promise.allSettled(
    Array.from({ length: REQUESTS }, (_, index) =>
      fetchOne(reactions[index % reactions.length]),
    ),
  );
  const gifs = new Map<string, Gif>();
  for (const answer of answers) {
    if (answer.status === "fulfilled" && answer.value) {
      gifs.set(answer.value.id, answer.value);
    }
  }
  const failed = answers.find((answer) => answer.status === "rejected");
  if (gifs.size === 0 && failed) throw failed.reason;
  return [...gifs.values()].slice(0, MAX_GIFS);
}

/** Where the GIF of a message is, or null when it is from GIPHY. */
export function getOtakuGifUrl(gifId: string): string | null {
  const parts = ID_PATTERN.exec(gifId);
  return parts && `${FILES_URL}/${parts[1]}/${parts[2]}.webp`;
}
