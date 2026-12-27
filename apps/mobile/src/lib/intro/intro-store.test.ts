import { useIntroStore } from "./intro-store";

describe("useIntroStore", () => {
  beforeEach(() => {
    useIntroStore.getState().actions.reset();
  });

  it("starts unseen and flips to seen after markSeen()", () => {
    expect(useIntroStore.getState().hasSeenIntro).toBe(false);

    useIntroStore.getState().actions.markSeen();
    expect(useIntroStore.getState().hasSeenIntro).toBe(true);
  });

  it("resets back to unseen", () => {
    useIntroStore.getState().actions.markSeen();
    expect(useIntroStore.getState().hasSeenIntro).toBe(true);

    useIntroStore.getState().actions.reset();
    expect(useIntroStore.getState().hasSeenIntro).toBe(false);
  });
});
