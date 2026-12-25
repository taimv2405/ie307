import { useEffect } from "react";
import { create } from "zustand";

const useStore = create<{ users: number }>(() => ({ users: 0 }));

export function useMarkMicrophone(isUsed: boolean) {
  useEffect(() => {
    if (!isUsed) return;
    useStore.setState(({ users }) => ({ users: users + 1 }));
    return () => useStore.setState(({ users }) => ({ users: users - 1 }));
  }, [isUsed]);
}

export function useIsMicrophoneUsed() {
  return useStore(({ users }) => users > 0);
}
