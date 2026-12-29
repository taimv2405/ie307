import { DEFAULT_NAME_CARD, type ProfileLook } from "@ie307/contracts";
import { BadRequestException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { MailService } from "../../../common/services/mail.service.js";
import { createDrizzleConfig } from "../../../config/database.config.js";
import type { Database } from "../../../db/relations.js";
import { climbFloors, users } from "../../../db/schema.js";
import { AuthService } from "./auth.service.js";

let db: Database;
let service: AuthService;

const look: ProfileLook = {
  picture: "drawing",
  drawing: {
    style: "cats",
    seed: "mochi",
    parts: { collar: null },
    colors: { fur: "#aa7744" },
  },
  frame: "torii",
  cover: null,
  card: {
    paper: "kinpaku",
    pattern: "seigaiha",
    font: "brush",
    kana: "ミン・アイン",
    seal: { text: "明", shape: "square", filled: true },
    stamps: ["hanoi", "osaka"],
  },
  season: "momiji",
};

async function addUser(email: string, avatarUrl: string | null = null) {
  const [user] = await db
    .insert(users)
    .values({ email, name: "Learner", avatarUrl })
    .returning({ id: users.id });
  return user.id;
}

beforeAll(async () => {
  const config = {
    get: () => undefined,
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  db = options.db as unknown as Database;
  service = new AuthService(
    db as unknown as ConstructorParameters<typeof AuthService>[0],
    config,
    {} as MailService,
  );
}, 60_000);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("profile look", () => {
  it("is saved, returned and kept when other fields change", async () => {
    const id = await addUser("look@example.com");

    expect((await service.getProfile(id)).look).toBeNull();
    expect((await service.updateProfile(id, { look })).look).toEqual(look);
    await service.updateProfile(id, { name: "Renamed" });
    expect((await service.getProfile(id)).look).toEqual(look);
  });

  it("keeps what is won on the climb for those who won it", async () => {
    const id = await addUser("climber@example.com");
    const card = { ...DEFAULT_NAME_CARD, paper: "unkai" as const };
    await expect(
      service.updateProfile(id, { look: { ...look, card } }),
    ).rejects.toThrow("Not won on the climb yet");

    await db.insert(climbFloors).values({
      userId: id,
      floor: "fuji",
      enteredAt: new Date(0),
      clearedAt: new Date(),
    });
    const saved = await service.updateProfile(id, { look: { ...look, card } });
    expect(saved.look?.card?.paper).toBe("unkai");

    for (const prize of [{ frame: "densha" }, { season: "umiyuki" }]) {
      await expect(
        service.updateProfile(id, { look: { ...look, ...prize } }),
      ).rejects.toThrow("Not won on the climb yet");
    }
  });

  it("keeps the card when an older app saves a look without one", async () => {
    const id = await addUser("older-app@example.com");
    await service.updateProfile(id, { look });

    const { card: _card, season: _season, ...olderLook } = look;
    await service.updateProfile(id, { look: { ...olderLook, frame: "cat" } });

    expect((await service.getProfile(id)).look).toEqual({
      ...look,
      frame: "cat",
    });
  });

  it.each([
    ["an unknown frame", { ...look, frame: "stolen" }],
    [
      "a name that is not in kana",
      { ...look, card: { ...look.card, kana: "Minh" } },
    ],
    [
      "more stamps than fit",
      {
        ...look,
        card: { ...look.card, stamps: ["hue", "nara", "kobe", "lima"] },
      },
    ],
    ["an unknown style", { ...look, cover: { ...look.drawing, style: "x" } }],
    [
      "a color that is not a color",
      { ...look, drawing: { ...look.drawing, colors: { fur: "url(#x)" } } },
    ],
  ])("rejects %s", async (name, invalid) => {
    const id = await addUser(`${name.replaceAll(" ", "-")}@example.com`);
    await expect(
      service.updateProfile(id, { look: invalid }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("interests", () => {
  it("are empty at first, then saved and returned", async () => {
    const id = await addUser("interests@example.com");
    expect((await service.getProfile(id)).interests).toEqual([]);

    await service.updateProfile(id, { interests: ["anime", "food"] });
    expect((await service.getProfile(id)).interests).toEqual(["anime", "food"]);
  });

  it.each([
    ["unknown ones", ["anime", "nonsense"]],
    ["repeated ones", ["anime", "anime"]],
    ["too many", ["anime", "manga", "music", "movies", "games", "books"]],
  ])("rejects %s", async (name, interests) => {
    const id = await addUser(`${name.replaceAll(" ", "-")}@example.com`);
    await expect(
      service.updateProfile(id, { interests }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("privacy", () => {
  it("shows everything at first, then keeps each switch", async () => {
    const id = await addUser("privacy@example.com");
    expect(await service.getProfile(id)).toMatchObject({
      hideCity: false,
      hideOnline: false,
      hasPassword: false,
    });

    await service.updateProfile(id, { hideCity: true });
    await service.updateProfile(id, { hideOnline: true });
    expect(await service.getProfile(id)).toMatchObject({
      hideCity: true,
      hideOnline: true,
    });
    await service.updateProfile(id, { hideCity: false });
    expect(await service.getProfile(id)).toMatchObject({
      hideCity: false,
      hideOnline: true,
    });
  });

  it("rejects anything but true or false", async () => {
    const id = await addUser("privacy-invalid@example.com");
    await expect(
      service.updateProfile(id, { hideCity: "yes" }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("Google sign-in", () => {
  const googlePhoto = "https://example.com/google.jpg";

  function answerAsGoogle(email: string) {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        Response.json({
          sub: `google-${email}`,
          email,
          email_verified: true,
          name: "Learner",
          picture: googlePhoto,
        }),
      ),
    );
  }

  it("keeps the photo the learner chose in the app", async () => {
    const chosen = "https://example.com/chosen.jpg";
    await addUser("chosen@example.com", chosen);
    answerAsGoogle("chosen@example.com");

    const { user } = await service.loginWithGoogle({ idToken: "token" });
    expect(user.avatarUrl).toBe(chosen);
  });

  it("uses the Google photo when there is none", async () => {
    await addUser("empty@example.com");
    answerAsGoogle("empty@example.com");

    const { user } = await service.loginWithGoogle({ idToken: "token" });
    expect(user.avatarUrl).toBe(googlePhoto);
  });
});

it.each([
  ["en", "en"],
  ["vi", "vi"],
  [undefined, "vi"],
])("sends the reset email for app language %s in %s", async (sent, used) => {
  const email = `reset-${sent}@example.com`;
  await addUser(email);
  const sendPasswordResetCode = vi.fn().mockResolvedValue({ delivered: true });
  const withMail = new AuthService(
    db as unknown as ConstructorParameters<typeof AuthService>[0],
    {} as ConfigService,
    {
      isSmtpConfigured: () => true,
      sendPasswordResetCode,
    } as unknown as MailService,
  );

  await withMail.forgotPassword({ email, language: sent });

  expect(sendPasswordResetCode).toHaveBeenCalledWith(
    expect.objectContaining({ to: email, language: used }),
  );
});
