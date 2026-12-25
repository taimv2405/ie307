import { type ProfileLook, shownLookSchema } from "@ie307/contracts";

type ShownPicture = { avatarUrl: string | null; look: ProfileLook | null };

/**
 * What other learners get to see. Someone who shows a drawing may be hiding
 * their photo on purpose, so only the picture in use leaves the server.
 */
export function toShownPicture(
  avatarUrl: string | null,
  storedLook: unknown,
): ShownPicture {
  const look = shownLookSchema.parse(storedLook);
  if (!look) return { avatarUrl, look: null };
  if (look.picture === "drawing" && look.drawing) {
    return { avatarUrl: null, look };
  }
  return { avatarUrl, look: { ...look, drawing: null } };
}
