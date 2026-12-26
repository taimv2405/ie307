import { sendChatMessageRequestSchema } from "@ie307/contracts";

import { fetchMoodGifs, getOtakuGifUrl } from "./otaku-gifs";

function mockAnswers(answer: (call: number) => string | null) {
  let call = 0;
  globalThis.fetch = jest.fn(() => {
    const url = answer(call++);
    return Promise.resolve({
      ok: url !== null,
      status: url === null ? 503 : 200,
      json: () => Promise.resolve({ url }),
    });
  }) as unknown as typeof fetch;
}

describe("fetchMoodGifs", () => {
  it("shows each GIF once, even when some requests fail", async () => {
    mockAnswers((call) =>
      call === 0
        ? null
        : `https://cdn.otakugifs.xyz/webps/laugh/file${call % 3}.webp`,
    );
    const gifs = await fetchMoodGifs("laugh");
    expect(gifs.map(({ id }) => id).sort()).toEqual([
      "otaku:laugh:file0",
      "otaku:laugh:file1",
      "otaku:laugh:file2",
    ]);
  });

  it("fails when nothing could be loaded", async () => {
    mockAnswers(() => null);
    await expect(fetchMoodGifs("laugh")).rejects.toThrow("503");
  });

  it("makes ids that can be sent and found again", async () => {
    const url = "https://cdn.otakugifs.xyz/webps/laugh/riJDVjG2il.webp";
    mockAnswers(() => url);
    const [{ id }] = await fetchMoodGifs("laugh");
    expect(getOtakuGifUrl(id)).toBe(url);
    const body = { kind: "gif", content: "GIF", mediaId: id };
    expect(sendChatMessageRequestSchema.safeParse(body).success).toBe(true);
  });
});

describe("getOtakuGifUrl", () => {
  it("leaves GIPHY ids and made up ones alone", () => {
    expect(getOtakuGifUrl("3o7abKhOpu0NwenH3O")).toBeNull();
    expect(getOtakuGifUrl("otaku:laugh:../../secret")).toBeNull();
  });
});
