import { focusManager, QueryClient } from "@tanstack/react-query";
import { AppState, Platform } from "react-native";

import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";

// The web version of React Query already watches the browser tab.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (status) => {
    focusManager.setFocused(status === "active");
  });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 2,
    },
  },
});

// What one account loaded must not show up for the next one on this device.
let shownUserId = useAuthStore.getState().user?.id;
useAuthStore.subscribe(({ user }) => {
  if (!user || user.id === shownUserId) return;
  shownUserId = user.id;
  queryClient.clear();
});
