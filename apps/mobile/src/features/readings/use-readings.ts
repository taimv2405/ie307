import { readingSchema, readingSummarySchema } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet } from "@/lib/api";

export function useReadings() {
  return useQuery({
    queryKey: ["readings"],
    queryFn: ({ signal }) =>
      apiGet("/readings", z.array(readingSummarySchema), signal),
  });
}

export function useReading(id: number) {
  return useQuery({
    queryKey: ["readings", id],
    queryFn: async ({ signal }) => {
      try {
        return await apiGet(`/readings/${id}`, readingSchema, signal);
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 400 || error.status === 404)
        ) {
          return null;
        }
        throw error;
      }
    },
  });
}
