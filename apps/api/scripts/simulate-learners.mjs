/**
 * Real accounts that search on the Match screen of a local API, to try matching
 * without a second person. One at a time searches for a while, with a pause in
 * between, so they meet you and never each other. In a chat they answer with
 * fixed sentences.
 *
 * Usage (start the API first, stop with Ctrl+C):
 *   node apps/api/scripts/simulate-learners.mjs
 *   node apps/api/scripts/simulate-learners.mjs --remove   deletes the accounts
 *
 * API_URL picks another port. Only this computer is allowed.
 */

import { setTimeout as sleep } from "node:timers/promises";

const API_URL = new URL(process.env.API_URL ?? "http://localhost:3000");
if (!["localhost", "127.0.0.1", "[::1]"].includes(API_URL.hostname)) {
  console.error("This makes test accounts, so it only runs on a local API.");
  process.exit(1);
}

const PASSWORD = "Simulated#2026";
const ANYONE = { levels: [], place: "anywhere", goal: "any", interests: [] };

const PEOPLE = [
  {
    key: "lan",
    name: "Lan (test)",
    profile: { jlptLevel: "N5", city: "danang", interests: ["food", "music"] },
    filters: ANYONE,
  },
  {
    key: "khoa",
    name: "Khoa (test)",
    profile: {
      jlptLevel: "N4",
      city: "hochiminh",
      interests: ["games", "anime"],
    },
    filters: ANYONE,
  },
  {
    // Picky, so this one is only offered, unless you are N1 yourself.
    key: "mai",
    name: "Mai (test)",
    profile: { jlptLevel: "N3", city: "osaka", interests: ["travel"] },
    filters: { ...ANYONE, levels: ["N1"] },
  },
];

const ANSWERS = [
  "そうなんですね！",
  "いいですね。もっと教えてください。",
  "私もそう思います！",
  "なるほど、ありがとうございます。",
];

const SEARCH_MS = 40_000;
const CHAT_MS = 3 * 60_000;
const randomMs = (from, to) => from + Math.random() * (to - from);

function log(text) {
  console.log(`${new Date().toLocaleTimeString("en-GB")}  ${text}`);
}

async function request(method, path, body, token) {
  const response = await fetch(new URL(path, API_URL), {
    method,
    headers: {
      "content-type": "application/json",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(`${method} ${path}: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

const getEmail = ({ key }) => `simulated-${key}@example.com`;

/** The access token, or null when the account does not exist. */
async function signIn(person) {
  const account = { email: getEmail(person), password: PASSWORD };
  try {
    return (await request("POST", "/auth/login", account)).accessToken;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

async function signUp(person) {
  const { accessToken } = await request("POST", "/auth/register", {
    email: getEmail(person),
    password: PASSWORD,
    name: person.name,
  });
  await request(
    "PATCH",
    "/auth/me",
    {
      ...person.profile,
      look: {
        picture: "drawing",
        drawing: {
          style: "adventurer",
          seed: person.key,
          parts: {},
          colors: {},
        },
        frame: null,
        cover: null,
      },
      finishSetup: true,
    },
    accessToken,
  );
  return accessToken;
}

/** Goes online like the app does, and keeps what the server sends. */
async function connect(token) {
  const url = new URL("/ws/social", API_URL);
  url.protocol = API_URL.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("token", token);
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", () => reject(new Error("No connection")), {
      once: true,
    });
  });
  return socket;
}

/** Resolves with the chat, or null when nobody was found in time. */
async function search(person, token) {
  const call = (method, path, body) => request(method, path, body, token);
  let status = await call("POST", "/social/match/join", {
    filters: person.filters,
  });
  const end = Date.now() + SEARCH_MS;
  while (status.status !== "matched" && Date.now() < end) {
    if (status.offer && !status.offer.confirmed) {
      const { partner } = status.offer;
      log(`${person.name} says yes to ${partner.name}, who does not quite fit`);
      status = await call("POST", "/social/match/offer", {
        partnerId: partner.id,
        accept: true,
      });
      continue;
    }
    await sleep(1_000);
    status = await call("GET", "/social/match");
  }
  if (status.status === "matched") return status.room;
  await call("POST", "/social/match/leave");
  return null;
}

async function chat(person, token, socket, room) {
  const say = (content) =>
    request("POST", `/social/rooms/${room.id}/messages`, { content }, token);

  let count = 0;
  socket.addEventListener("message", ({ data }) => {
    const event = JSON.parse(data);
    if (event.type !== "message" || event.roomId !== room.id) return;
    if (event.message.senderId !== room.partner.id) return;
    const answer = ANSWERS[count % ANSWERS.length];
    count += 1;
    setTimeout(() => void say(answer).catch(() => undefined), 1_500);
  });
  await sleep(4_000);
  await say("はじめまして！よろしくお願いします。");
  await sleep(CHAT_MS);
}

const busy = new Set();

async function takeTurn(person) {
  const token = (await signIn(person)) ?? (await signUp(person));
  const socket = await connect(token);
  // Online first, and only then searching, like someone with the app open.
  await sleep(3_000);
  const seconds = SEARCH_MS / 1_000;
  log(`${person.name} searches for ${seconds} s (${person.profile.jlptLevel})`);
  const room = await search(person, token);
  if (!room) {
    log(`${person.name} found nobody and stops`);
    socket.close();
    return;
  }

  log(`${person.name} is matched with ${room.partner.name}`);
  busy.add(person.key);
  void chat(person, token, socket, room)
    .catch((error) => log(`${person.name}: ${error.message}`))
    .finally(() => {
      socket.close();
      busy.delete(person.key);
    });
}

async function remove() {
  for (const person of PEOPLE) {
    const token = await signIn(person);
    if (!token) continue;
    await request("POST", "/account/delete", { password: PASSWORD }, token);
    log(`Deleted ${person.name}`);
  }
}

async function run() {
  log(`Searching on ${API_URL.origin}. Stop with Ctrl+C.`);
  for (let turn = 0; ; turn += 1) {
    const person = PEOPLE[turn % PEOPLE.length];
    if (!busy.has(person.key)) await takeTurn(person);
    await sleep(randomMs(4_000, 12_000));
  }
}

try {
  await (process.argv.includes("--remove") ? remove() : run());
} catch (error) {
  const reason = error.cause?.code ?? error.message;
  console.error(`Stopped: ${reason}. Is the API running on ${API_URL.origin}?`);
  process.exit(1);
}
