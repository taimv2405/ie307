import { router } from "expo-router";
import { useEffect } from "react";

const SCHEME = /^ie307:\/\/\/*/;
const OPEN_TO_ALL = /^\/(auth|legal)\//;

let pendingPath: string | null = null;

export function keepLink(url: string) {
  if (!SCHEME.test(url)) return;
  const path = url.replace(SCHEME, "/");
  if (path !== "/" && !OPEN_TO_ALL.test(path)) pendingPath = path;
}

// Not inside the hook: React Compiler would read pendingPath after it is cleared.
function openKeptLink() {
  if (pendingPath === null) return;
  const path = pendingPath;
  pendingPath = null;
  router.push(path as Parameters<typeof router.push>[0]);
}

export function usePendingLink(canOpen: boolean) {
  useEffect(() => {
    if (canOpen) openKeptLink();
  }, [canOpen]);
}
