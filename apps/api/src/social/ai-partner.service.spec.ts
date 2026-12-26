import { AiModule } from "@nestjs/ai";
import { FakeModel } from "@nestjs/ai/testing";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import { ThrottlerModule } from "@nestjs/throttler";
import { expect, it } from "vitest";
import { AiPartnerService } from "./ai-partner.service.js";
import { VIRTUAL_PARTNERS } from "./virtual-partners.js";

type Answers = ConstructorParameters<typeof FakeModel>[0];

async function createPartner(answers: Answers, key = "key") {
  const model = new FakeModel(answers);
  const module = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        ignoreEnvFile: true,
        ignoreEnvVars: true,
        load: [() => ({ GEMINI_API_KEY: key })],
      }),
      AiModule.forRoot({ models: { chat: model, chatBackup: model } }),
      ThrottlerModule.forRoot(),
    ],
    providers: [AiPartnerService],
  }).compile();
  module.useLogger(false);
  const service = module.get(AiPartnerService);
  const say = (content: string, learnerId = 1) =>
    service.reply({
      partner: VIRTUAL_PARTNERS[0],
      learnerId,
      learnerLevel: "N5",
      topic: "好きな食べ物は何ですか？",
      history: [
        { isLearner: false, kind: "text", content: "こんにちは！" },
        { isLearner: true, kind: "sticker", content: "😊" },
        { isLearner: true, kind: "text", content },
      ],
    });
  return { say, model };
}

it("answers in Japanese at the learner's level and corrects mistakes", async () => {
  const { say, model } = await createPartner([
    {
      object: {
        reply: " いいですね！何ラーメンが好きですか？ ",
        correction: "私はラーメンが好きです。",
      },
    },
  ]);
  await expect(say("私はラーメンを好きです")).resolves.toEqual({
    content: "いいですね！何ラーメンが好きですか？",
    correction: "私はラーメンが好きです。",
  });

  const [{ instructions, lastUserMessage }] = model.calls;
  expect(instructions).toContain("JLPT N5");
  expect(instructions).toContain("never claim to be a person");
  expect(lastUserMessage).toContain("[sticker]");
  expect(lastUserMessage).toContain("私はラーメンを好きです");
});

it("keeps quiet about a correction that changes nothing", async () => {
  const { say } = await createPartner([
    { object: { reply: "はい！", correction: "ラーメンが好きです。" } },
  ]);
  await expect(say("ラーメンが好きです！")).resolves.toEqual({
    content: "はい！",
    correction: null,
  });
});

it("asks the second model when the first gives nothing to show", async () => {
  const { say, model } = await createPartner([
    { object: { reply: "Sorry, I only speak English.", correction: null } },
    { object: { reply: "はい、好きです！", correction: null } },
  ]);
  await expect(say("寿司は好きですか？")).resolves.toMatchObject({
    content: "はい、好きです！",
  });
  expect(model.calls).toHaveLength(2);
});

it("gives no answer without a key, after errors, or to too many questions", async () => {
  const withoutKey = await createPartner([], "");
  await expect(withoutKey.say("こんにちは")).resolves.toBeNull();
  expect(withoutKey.model.calls).toHaveLength(0);

  const broken = await createPartner([new Error("busy"), new Error("busy")]);
  await expect(broken.say("こんにちは")).resolves.toBeNull();

  const { say } = await createPartner(() => ({
    object: { reply: "はい", correction: null },
  }));
  const answers = [];
  for (let i = 0; i < 14; i += 1) answers.push(await say("こんにちは"));
  expect(answers.filter((answer) => answer === null)).toHaveLength(2);
  await expect(say("こんにちは", 2)).resolves.not.toBeNull();
});
