import type { z } from "zod";

import { ApiError } from "@/lib/api";

import { authorizedFetch } from "./auth-api";

export async function authorizedRequest<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit,
): Promise<z.output<T>> {
  const response = await authorizedFetch(path, init);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `${init?.method ?? "GET"} ${path} failed with ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}
