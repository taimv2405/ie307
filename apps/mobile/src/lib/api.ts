import Constants from "expo-constants";
import { Platform } from "react-native";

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
