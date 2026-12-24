import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import type { AuthUser } from "@/lib/auth";
import { updateProfile } from "@/lib/auth/auth-api";
import i18n from "@/lib/i18n";
import { useLearningPreferencesStore } from "@/lib/learning/preferences";

import { MyProfileFields, type ProfileField } from "./my-profile-fields";

jest.mock("@/lib/auth/auth-api", () => ({ updateProfile: jest.fn() }));
jest.mock("@/components/city-sheet", () => ({ CitySheet: () => null }));
// The real one needs its native side.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
const update = jest.mocked(updateProfile);

const USER: AuthUser = {
  id: "1",
  email: "learner@example.com",
  name: "Minh",
  role: "learner",
  provider: "email",
  avatarUrl: null,
  bio: null,
  jlptLevel: "N5",
  city: null,
  look: null,
  interests: [],
};
const openLook = jest.fn();

function Fields({ user }: { user: AuthUser }) {
  const [editing, setEditing] = useState<ProfileField | null>(null);
  return (
    <MyProfileFields
      user={user}
      status={null}
      editing={editing}
      onEdit={setEditing}
      onOpenLook={openLook}
    />
  );
}

async function open(changes?: Partial<AuthUser>) {
  const client = new QueryClient();
  await render(
    <QueryClientProvider client={client}>
      <Fields user={{ ...USER, ...changes }} />
    </QueryClientProvider>,
  );
}

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(async () => {
  update.mockReset().mockResolvedValue(USER);
  openLook.mockReset();
  await i18n.changeLanguage("en");
});

it("saves only the name, without the spaces around it", async () => {
  await open();
  await press("my-profile-name");
  await fireEvent.changeText(
    screen.getByTestId("my-profile-name-input"),
    "  Minh Anh ",
  );
  await press("my-profile-save");

  expect(update.mock.calls).toEqual([[{ name: "Minh Anh" }]]);
  expect(await screen.findByTestId("my-profile-name")).toBeTruthy();
});

it("refuses a name that is too short", async () => {
  await open();
  await press("my-profile-name");
  await fireEvent.changeText(screen.getByTestId("my-profile-name-input"), "M ");
  await press("my-profile-save");

  expect(update).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toBeTruthy();
});

it("keeps what was typed when saving fails", async () => {
  update.mockRejectedValue(new Error("offline"));
  jest.spyOn(console, "error").mockImplementation(() => {});
  await open();
  await press("my-profile-bio");
  const text = "I like ramen";
  await fireEvent.changeText(screen.getByTestId("my-profile-bio-input"), text);
  await press("my-profile-save");

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByTestId("my-profile-bio-input").props.value).toBe(text);
});

it("changes the study level together with the profile level", async () => {
  await open();
  await press("my-profile-level");
  await press("my-profile-level-N2");

  expect(await screen.findByTestId("my-profile-level")).toBeTruthy();
  expect(update.mock.calls).toEqual([[{ jlptLevel: "N2" }]]);
  expect(useLearningPreferencesStore.getState().level).toBe("N2");
});

it("invites adding what is missing and opens that part of the studio", async () => {
  await open();
  expect(screen.getByText("Add an avatar")).toBeTruthy();
  expect(screen.getByText("Add a cover")).toBeTruthy();

  await press("my-profile-frame");
  expect(openLook).toHaveBeenCalledWith("frame");
});

it("names a photo as a photo", async () => {
  await open({ avatarUrl: "https://example.com/me.jpg" });
  expect(screen.getByText("Photo")).toBeTruthy();
});

it("saves the picked interests, up to the limit", async () => {
  await open({ interests: ["anime", "manga"] });
  await press("my-profile-interests");
  for (const id of ["manga", "music", "food", "travel", "pets", "nature"]) {
    await press(`interest-${id}`);
  }
  expect(screen.getByText("5/5 picked")).toBeTruthy();
  await press("my-profile-save");

  expect(update.mock.calls).toEqual([
    [{ interests: ["anime", "music", "food", "travel", "pets"] }],
  ]);
});

it("does not save interests that did not change", async () => {
  await open({ interests: ["anime"] });
  await press("my-profile-interests");
  await press("my-profile-save");

  expect(update).not.toHaveBeenCalled();
  expect(screen.getByTestId("my-profile-interests")).toBeTruthy();
});
