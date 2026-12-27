import { shadowingResultSchema, shadowingSampleSchema } from "@ie307/contracts";

import { authorizedRequest } from "@/lib/auth/authorized-request";
import { readForUpload } from "@/lib/voice/upload-file";

import { readPcm } from "./wav";

export async function fetchSample(text: string, signal?: AbortSignal) {
  const { audio, words } = await authorizedRequest(
    "/shadowing/sample",
    shadowingSampleSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal,
    },
  );
  const wav = Uint8Array.from(atob(audio), (char) => char.charCodeAt(0));
  return { wav, pcm: readPcm(wav), words };
}

export async function assessShadowing(
  text: string,
  uri: string,
  signal?: AbortSignal,
) {
  const body = new FormData();
  body.append("audio", await readForUpload(uri), "sentence.wav");
  body.append("text", text);
  return authorizedRequest("/shadowing/assess", shadowingResultSchema, {
    method: "POST",
    body,
    signal,
  });
}
