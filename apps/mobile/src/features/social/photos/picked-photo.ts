import type { ChatImage } from "@ie307/contracts";

export const PHOTO_SOURCES = ["camera", "library"] as const;
export type PhotoSource = (typeof PHOTO_SOURCES)[number];

/** A photo on this device, small enough to send. */
export type PickedPhoto = ChatImage & { uri: string };

export type PickedPhotos = {
  photos: PickedPhoto[];
  /** Unreadable also stands for a GIF that is too large. */
  problem: "denied" | "unreadable" | null;
};
