import { readingSummarySchema } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { apiGet } from "@/lib/api";

export function useReadings() {
  return useQuery({
    queryKey: ["readings"],
    queryFn: ({ signal }) =>
      apiGet("/readings", z.array(readingSummarySchema), signal),
  });
}
