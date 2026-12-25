import * as Linking from "expo-linking";

type SystemPath = { path: string; initial: boolean };

// Android reopens a closed app with its old intent, only expo-linking has the new link.
export function redirectSystemPath({ path, initial }: SystemPath) {
  const latestUrl = Linking.getLinkingURL();
  Linking.clearInitialURL();
  return initial && latestUrl?.startsWith("ie307://") ? latestUrl : path;
}
