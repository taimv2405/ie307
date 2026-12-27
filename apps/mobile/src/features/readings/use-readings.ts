import {
  CreateReadingInput,
  readingSchema,
  readingSummarySchema,
} from "@ie307/contracts";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/auth";
import { authorizedRequest } from "@/lib/auth/authorized-request";

export function useReadings() {
  const userId = useAuthUser()?.id;

  return useQuery({
    queryKey: ["readings", userId],
    queryFn: userId
      ? ({ signal }) =>
          authorizedRequest("/readings", z.array(readingSummarySchema), {
            signal,
          })
      : skipToken,
  });
}

export function useReading(id: number) {
  const userId = useAuthUser()?.id;

  return useQuery({
    queryKey: ["readings", userId, id],
    queryFn: userId
      ? async ({ signal }) => {
          try {
            return await authorizedRequest(`/readings/${id}`, readingSchema, {
              signal,
            });
          } catch (error) {
            if (
              error instanceof ApiError &&
              (error.status === 400 || error.status === 404)
            ) {
              return null;
            }
            throw error;
          }
        }
      : skipToken,
  });
}

export function useCreateReading() {
  const userId = useAuthUser()?.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateReadingInput) =>
      authorizedRequest("/readings", readingSchema, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
    onSuccess: (reading) => {
      queryClient.setQueryData(["readings", userId, reading.id], reading);
      void queryClient.invalidateQueries({ queryKey: ["readings", userId] });
    },
  });
}
