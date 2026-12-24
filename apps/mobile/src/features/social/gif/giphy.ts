import { z } from "zod";

import { ApiError } from "@/lib/api";

// GIPHY asks apps to call it straight from the device and not to store its
// responses or media links. A chat message therefore keeps only the GIF's id,
// and each phone looks the picture up again.

const GIPHY_URL = "https://api.giphy.com/v1/gifs";
const API_KEY = process.env.EXPO_PUBLIC_GIPHY_API_KEY?.trim() ?? "";
const PAGE_SIZE = 30;
const MAX_QUERY_LENGTH = 50;
const BATCH_DELAY_MS = 40;

export const isGifSearchEnabled = API_KEY.length > 0;

const gifSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().catch(""),
    images: z.object({
      fixed_width: z.object({
        url: z.url(),
        webp: z.url().optional().catch(undefined),
        width: z.coerce.number().positive(),
        height: z.coerce.number().positive(),
      }),
    }),
  })
  .transform(({ id, title, images: { fixed_width: image } }) => ({
    id,
    title,
    url: image.webp ?? image.url,
    aspectRatio: image.width / image.height,
  }));
export type Gif = z.output<typeof gifSchema>;

const responseSchema = z.object({
  // Skips the odd GIF that lacks this size instead of failing the whole page.
  data: z
    .array(z.unknown())
    .transform((items) =>
      items.flatMap((item) => gifSchema.safeParse(item).data ?? []),
    ),
});

async function request(path: string, params: Record<string, string>) {
  const query = new URLSearchParams({ api_key: API_KEY, ...params });
  const response = await fetch(`${GIPHY_URL}${path}?${query.toString()}`);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `GIPHY${path} failed with ${response.status}`,
    );
  }
  return responseSchema.parse(await response.json()).data;
}

export function searchGifs(query: string, language: string) {
  const common = { limit: String(PAGE_SIZE), rating: "g" };
  const wanted = query.trim().slice(0, MAX_QUERY_LENGTH);
  return wanted
    ? request("/search", { ...common, q: wanted, lang: language })
    : request("/trending", common);
}

type Waiting = {
  id: string;
  resolve: (gif: Gif | null) => void;
  reject: (error: unknown) => void;
};
let waiting: Waiting[] = [];

async function flush() {
  const batch = waiting;
  waiting = [];
  try {
    const ids = [...new Set(batch.map(({ id }) => id))];
    const gifs = await request("", { ids: ids.join(",") });
    const byId = new Map(gifs.map((gif) => [gif.id, gif]));
    batch.forEach(({ id, resolve }) => resolve(byId.get(id) ?? null));
  } catch (error) {
    batch.forEach(({ reject }) => reject(error));
  }
}

/** Opening a chat asks for all of its GIFs in one request. */
export function fetchGif(id: string): Promise<Gif | null> {
  return new Promise((resolve, reject) => {
    if (waiting.length === 0) {
      setTimeout(() => void flush(), BATCH_DELAY_MS);
    }
    waiting.push({ id, resolve, reject });
  });
}
