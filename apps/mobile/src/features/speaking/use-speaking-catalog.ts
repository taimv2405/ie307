import { useEffect, useState } from "react";

import {
  getSpeakingGroups,
  getSpeakingPhrases,
  getSpeakingTopics,
} from "./speaking-catalog-api";

type Resource<T> = {
  key: string | null;
  revision: number;
  data: T[];
  loading: boolean;
  error: boolean;
};

function useCatalogResource<T>(
  key: string | null,
  load: (key: string, signal: AbortSignal) => Promise<T[]>,
) {
  const [selection, setSelection] = useState({ key, revision: 0 });
  if (selection.key !== key) {
    setSelection({ key, revision: selection.revision + 1 });
  }
  const revision = selection.revision;
  const [state, setState] = useState<Resource<T>>({
    key: null,
    revision: 0,
    data: [],
    loading: false,
    error: false,
  });

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => {
      controller.abort();
      if (active) {
        active = false;
        setState({ key, revision, data: [], loading: false, error: true });
      }
    }, 15000);

    void load(key, controller.signal)
      .then((data) => {
        if (active)
          setState({ key, revision, data, loading: false, error: false });
      })
      .catch(() => {
        if (active)
          setState({ key, revision, data: [], loading: false, error: true });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [key, revision, load]);

  const current =
    key !== null && state.key === key && state.revision === revision;
  return {
    data: current ? state.data : [],
    loading: key !== null && (!current || state.loading),
    error: current && state.error,
    retry: () =>
      setSelection((value) => ({ ...value, revision: value.revision + 1 })),
  };
}

const loadGroups = (_key: string, signal: AbortSignal) =>
  getSpeakingGroups(signal);

export function useSpeakingCatalog() {
  const [groupId, setGroupId] = useState<string | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const groups = useCatalogResource("groups", loadGroups);
  const topics = useCatalogResource(groupId, getSpeakingTopics);
  const phrases = useCatalogResource(topicId, getSpeakingPhrases);

  function selectGroup(id: string | null) {
    if (id === groupId) return;
    setGroupId(id);
    setTopicId(null);
  }

  return {
    groups,
    topics,
    phrases,
    groupId,
    topicId,
    selectGroup,
    selectTopic: setTopicId,
  };
}
