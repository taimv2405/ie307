import Constants from "expo-constants";
import { Platform } from "react-native";
import type { z } from "zod";

const API_PORT = 3000;

function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  const devHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (!configured) {
    return `http://${devHost ?? "localhost"}:${API_PORT}`;
  }
  const url = configured.replace(/\/+$/, "");
  // On a phone localhost is the phone, not the computer that runs the API.
  return Platform.OS !== "web" && devHost
    ? url.replace(/\/\/localhost\b/, `//${devHost}`)
    : url;
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiGet<T extends z.ZodType>(
  path: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `GET ${path} failed with ${response.status}`,
    );
  }
  return schema.parse(await response.json());
}
