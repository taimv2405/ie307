import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { logger } from "@/lib/logger";

import {
  blockLearner,
  fetchBlockedLearners,
  unblockLearner,
} from "./safety-api";

const BLOCKS_KEY = ["socialBlocks"];

export function useBlockedLearners() {
  return useQuery({
    queryKey: BLOCKS_KEY,
    queryFn: fetchBlockedLearners,
    staleTime: 30_000,
    retry: 1,
  });
}

function useBlockChange(change: typeof blockLearner) {
  const queryClient = useQueryClient();

  return useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: change,
    onSuccess: (list) => {
      queryClient.setQueryData(BLOCKS_KEY, list);
      // Almost every list in the app can show that person.
      void queryClient.invalidateQueries();
    },
    onError: (error) => logger.error("Could not change a block", error),
  });
}

export function useBlockLearner() {
  return useBlockChange(blockLearner);
}

export function useUnblockLearner() {
  return useBlockChange(unblockLearner);
}
