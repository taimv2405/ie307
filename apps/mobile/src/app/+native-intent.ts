import * as Linking from "expo-linking";

import { hasEnteredApp } from "@/lib/auth";
import { keepLink } from "@/lib/pending-link";

type SystemPath = { path: string; initial: boolean };

// Android reopens a closed app with its old intent, only expo-linking has the new link.
export function redirectSystemPath({ path, initial }: SystemPath) {
  const latestUrl = Linking.getLinkingURL();
  Linking.clearInitialURL();
  const url = initial && latestUrl?.startsWith("ie307://") ? latestUrl : path;
  if (!hasEnteredApp()) keepLink(url);
  return url;
}
