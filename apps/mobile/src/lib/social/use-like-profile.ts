import type { LearnerProfileResponse, ProfileLikes } from "@ie307/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logger } from "@/lib/logger";

import { likeProfile } from "./social-api";

/** Likes or unlikes a profile. The heart answers at once, before the server. */
export function useLikeProfile(userId: number) {
  const queryClient = useQueryClient();
  const profileKey = ["socialProfile", userId];
  const mutationKey = ["likeProfile", userId];

  function show(getLikes: (profile: LearnerProfileResponse) => ProfileLikes) {
    queryClient.setQueryData<LearnerProfileResponse>(
      profileKey,
      (profile) => profile && { ...profile, ...getLikes(profile) },
    );
  }
  // An answer to an earlier tap must not undo what a later tap already shows.
  const isLastTap = () => queryClient.isMutating({ mutationKey }) === 1;

  return useMutation({
    mutationKey,
    // One after the other, so quick taps reach the server in order.
    scope: { id: mutationKey.join() },
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: (liked: boolean) => likeProfile(userId, { liked }),
    onMutate: async (liked) => {
      await queryClient.cancelQueries({ queryKey: profileKey });
      show(({ likesCount, likedByMe }) => ({
        likesCount: Math.max(0, likesCount + Number(liked) - Number(likedByMe)),
        likedByMe: liked,
      }));
    },
    onSuccess: (likes) => {
      if (isLastTap()) show(() => likes);
    },
    onError: (error, liked) => {
      logger.error("Could not save a like", error);
      if (!isLastTap()) return;
      show(({ likesCount, likedByMe }) =>
        likedByMe === liked
          ? {
              likesCount: Math.max(0, likesCount + (liked ? -1 : 1)),
              likedByMe: !liked,
            }
          : { likesCount, likedByMe },
      );
      void queryClient.invalidateQueries({ queryKey: profileKey });
    },
  });
}
