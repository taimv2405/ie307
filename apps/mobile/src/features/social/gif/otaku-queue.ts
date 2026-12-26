/** The service turns down anyone who loads more than about one GIF a second. */
const GAP_MS = 1100;

type Turn = { url: string; start: () => void };

let waiting: Turn[] = [];
let isResting = false;
/** These come from the cache of the device now, so they need no turn. */
const loadedUrls = new Set<string>();

function startNext() {
  if (isResting) return;
  const turn = waiting.shift();
  if (!turn) return;
  isResting = true;
  setTimeout(() => {
    isResting = false;
    startNext();
  }, GAP_MS);
  turn.start();
}

/**
 * Calls `start` when it is this GIF's turn. GIFs in messages go before the ones
 * to choose from. Returns a function that gives the turn away.
 */
export function waitForTurn(
  url: string,
  isInMessage: boolean,
  start: () => void,
): () => void {
  const turn = { url, start };
  if (isInMessage) waiting.unshift(turn);
  else waiting.push(turn);
  startNext();
  return () => {
    waiting = waiting.filter((other) => other !== turn);
  };
}

export function hasLoaded(url: string) {
  return loadedUrls.has(url);
}

export function rememberLoaded(url: string) {
  loadedUrls.add(url);
}
