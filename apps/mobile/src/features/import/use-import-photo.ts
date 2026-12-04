import { useRouter } from "expo-router";

import { useRecoverPendingPhoto, useTakePhoto } from "./use-take-photo";

export function useImportPhoto() {
  const router = useRouter();
  const openPhoto = (uri: string) =>
    router.push({ pathname: "/import", params: { uri } });

  useRecoverPendingPhoto(openPhoto);
  return useTakePhoto(openPhoto);
}
