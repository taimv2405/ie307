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
import { authorizedFetch } from "@/lib/auth/auth-api";
import { authorizedRequest } from "@/lib/auth/authorized-request";

import { preloadReadings } from "./preload-readings";
import { getSavedReadings } from "./saved-readings";

export function useReadings() {
  const userId = useAuthUser()?.id;

  return useQuery({
    queryKey: ["readings", userId],
    queryFn: userId
      ? async ({ signal }) => {
          const list = await authorizedRequest(
            "/readings",
            z.array(readingSummarySchema),
            { signal },
          );
          getSavedReadings(userId)?.actions.saveList(list);
          void preloadReadings(userId);
          return list;
        }
      : skipToken,
    initialData: () => getSavedReadings(userId)?.list ?? undefined,
    initialDataUpdatedAt: 0,
  });
}

export function useReading(id: number) {
  const userId = useAuthUser()?.id;

  return useQuery({
    queryKey: ["readings", userId, id],
    queryFn: userId
      ? async ({ signal }) => {
          try {
            const reading = await authorizedRequest(
              `/readings/${id}`,
              readingSchema,
              { signal },
            );
            getSavedReadings(userId)?.actions.saveOpened(reading);
            void preloadReadings(userId);
            return reading;
          } catch (error) {
            if (
              error instanceof ApiError &&
              (error.status === 400 || error.status === 404)
            ) {
              getSavedReadings(userId)?.actions.remove(id);
              return null;
            }
            throw error;
          }
        }
      : skipToken,
    initialData: () =>
      getSavedReadings(userId)?.opened.find((reading) => reading.id === id),
    initialDataUpdatedAt: 0,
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
      getSavedReadings(userId)?.actions.saveOpened(reading);
      void queryClient.invalidateQueries({ queryKey: ["readings", userId] });
    },
  });
}

export function useDeleteReading() {
  const userId = useAuthUser()?.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const response = await authorizedFetch(`/readings/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new ApiError(
          response.status,
          `DELETE /readings/${id} failed with ${response.status}`,
        );
      }
    },
    onSuccess: (_data, id) => {
      getSavedReadings(userId)?.actions.remove(id);
      queryClient.removeQueries({ queryKey: ["readings", userId, id] });
      void queryClient.invalidateQueries({ queryKey: ["readings", userId] });
    },
  });
}
