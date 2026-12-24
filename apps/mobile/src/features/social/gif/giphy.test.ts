import { fetchGif, searchGifs } from "./giphy";

function toItem(id: string, image: object | null) {
  return { id, title: id, images: image ? { fixed_width: image } : {} };
}

const image = {
  url: "https://media.giphy.com/a.gif",
  webp: "https://media.giphy.com/a.webp",
  width: "200",
  height: "100",
};

function mockResponse(data: unknown[]) {
  const fetchMock = jest.fn((_url: string) =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ data }) }),
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe("searchGifs", () => {
  it("reads the size as a number and skips GIFs without that size", async () => {
    mockResponse([toItem("a", image), toItem("b", null)]);
    expect(await searchGifs("cat", "vi")).toEqual([
      {
        id: "a",
        title: "a",
        url: "https://media.giphy.com/a.webp",
        aspectRatio: 2,
      },
    ]);
  });

  it("shows trending GIFs until something is typed", async () => {
    const fetchMock = mockResponse([]);
    await searchGifs("  ", "vi");
    await searchGifs("mèo", "vi");
    expect(fetchMock.mock.calls[0][0]).toContain("/trending?");
    expect(fetchMock.mock.calls[1][0]).toContain("/search?");
  });
});

describe("fetchGif", () => {
  it("asks for the GIFs of a chat in one request", async () => {
    const fetchMock = mockResponse([toItem("a", image)]);
    const [a, sameA, missing] = await Promise.all([
      fetchGif("a"),
      fetchGif("a"),
      fetchGif("gone"),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a?.id).toBe("a");
    expect(sameA).toEqual(a);
    expect(missing).toBeNull();
  });
});
