import { renderHook } from "@testing-library/react-native";
import { router } from "expo-router";

import { keepLink, usePendingLink } from "./pending-link";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

const push = jest.mocked(router.push);

beforeEach(() => push.mockClear());

it("opens the link once the learner has entered the app", async () => {
  keepLink("ie307://review?card=word-1");
  const { rerender } = await renderHook(
    ({ canOpen }: { canOpen: boolean }) => usePendingLink(canOpen),
    { initialProps: { canOpen: false } },
  );
  expect(push).not.toHaveBeenCalled();

  await rerender({ canOpen: true });
  expect(push).toHaveBeenCalledWith("/review?card=word-1");

  await rerender({ canOpen: false });
  await rerender({ canOpen: true });
  expect(push).toHaveBeenCalledTimes(1);
});

it.each([
  "ie307://",
  "ie307://auth/google?code=1",
  "ie307://legal/privacy",
  "exp+ie307://expo-development-client/?url=http%3A%2F%2Flocalhost",
])("leaves %s to the router", async (url) => {
  keepLink(url);
  await renderHook(() => usePendingLink(true));
  expect(push).not.toHaveBeenCalled();
});
