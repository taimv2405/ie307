import { waitForTurn } from "./otaku-queue";

describe("waitForTurn", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.runAllTimers();
    jest.useRealTimers();
  });

  it("starts one GIF at a time, those in messages first", () => {
    const started: string[] = [];
    const add = (url: string, isInMessage = false) =>
      waitForTurn(url, isInMessage, () => started.push(url));
    add("a");
    add("b");
    const giveUp = add("c");
    add("d");
    add("message", true);
    expect(started).toEqual(["a"]);

    jest.advanceTimersByTime(1000);
    expect(started).toEqual(["a"]);
    jest.advanceTimersByTime(200);
    expect(started).toEqual(["a", "message"]);

    giveUp();
    jest.runAllTimers();
    expect(started).toEqual(["a", "message", "b", "d"]);
  });
});
