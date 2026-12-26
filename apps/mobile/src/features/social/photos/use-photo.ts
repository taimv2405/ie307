import { useQuery } from "@tanstack/react-query";

import { loadPhoto } from "@/lib/social/social-api";

import type { TimelineMessage } from "../chat/build-timeline";

export function getPhotoKey(messageId: number) {
  return ["chatPhoto", messageId];
}

/** The address of a photo on this device, once it is there. */
export function usePhoto({ id, roomId, localUri }: TimelineMessage) {
  const { data, isError } = useQuery({
    queryKey: getPhotoKey(id),
    queryFn: () => loadPhoto(roomId, id),
    enabled: !localUri,
    staleTime: Infinity,
    retry: 1,
  });
  return { uri: localUri ?? data, isError: !localUri && isError };
}
