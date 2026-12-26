import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { HUNT_OBJECT_IDS, type HuntObjectId } from "@ie307/contracts";
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { InferenceSession, Tensor } from "onnxruntime-node";
import { HUNT_CLASSES } from "./hunt-classes.js";

/** D-FINE-S trained on Objects365, under the Apache 2.0 license. */
const MODEL_URL =
  "https://huggingface.co/onnx-community/dfine_s_obj365-ONNX/resolve/a61e4cdfe4f9d3188a305d91e37dbf38688ffbb8/onnx/model.onnx";
const MODEL_SHA256 =
  "372feaa33ac6ba67d7df8589628f6abc395b3c6981c4edc70dfcfe2949751120";
const DOWNLOAD_TIMEOUT_MS = 90_000;
const INPUT_SIZE = 640;
const MIN_SCORE = 0.35;
const MAX_PIXELS = 30_000_000;

function isModel(file: Buffer) {
  return createHash("sha256").update(file).digest("hex") === MODEL_SHA256;
}

/** Too large for the repository, so it is downloaded once and kept. */
async function loadModel(): Promise<Buffer> {
  const folder = path.join(tmpdir(), "ie307-models");
  const target = path.join(folder, `${MODEL_SHA256.slice(0, 16)}.onnx`);
  const saved = await readFile(target).catch(() => null);
  if (saved && isModel(saved)) return saved;

  const response = await fetch(MODEL_URL, {
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`The model download answered ${response.status}`);
  }
  const file = Buffer.from(await response.arrayBuffer());
  if (!isModel(file))
    throw new Error("The downloaded model is not the right one");

  await mkdir(folder, { recursive: true });
  const partial = `${target}.${process.pid}`;
  await writeFile(partial, file);
  await rename(partial, target);
  return file;
}

/** The objects in the model's answer, the surest first. */
export function readDetections(
  scores: ArrayLike<number>,
  classCount: number,
): HuntObjectId[] {
  const best = new Float32Array(classCount);
  for (let i = 0; i < scores.length; i += 1) {
    const score = 1 / (1 + Math.exp(-scores[i]));
    if (score > best[i % classCount]) best[i % classCount] = score;
  }
  return HUNT_OBJECT_IDS.map((id) => ({
    id,
    score: Math.max(...HUNT_CLASSES[id].map((index) => best[index])),
  }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
}

@Injectable()
export class ObjectDetector {
  private readonly logger = new Logger(ObjectDetector.name);
  private session: Promise<InferenceSession> | null = null;
  /** One photo at a time, so whoever was first also gets the answer first. */
  private lastJob: Promise<unknown> = Promise.resolve();

  /** Downloads and loads the model, which takes a while the first time. */
  async prepare(): Promise<void> {
    await this.getSession();
  }

  /** What the photo shows. It is only looked at in memory, never saved. */
  detect(photo: Buffer): Promise<HuntObjectId[]> {
    const job = this.lastJob.then(() => this.run(photo));
    this.lastJob = job.catch(() => undefined);
    return job;
  }

  private getSession(): Promise<InferenceSession> {
    // Imported here, so that the rest of the API runs without these libraries.
    this.session ??= Promise.all([import("onnxruntime-node"), loadModel()])
      .then(([ort, model]) =>
        ort.InferenceSession.create(model, { intraOpNumThreads: 1 }),
      )
      .catch((error: unknown) => {
        this.session = null;
        this.logger.error("Could not load the object detector", error);
        throw new ServiceUnavailableException(
          "Photos cannot be checked right now",
        );
      });
    return this.session;
  }

  private async run(photo: Buffer): Promise<HuntObjectId[]> {
    const session = await this.getSession();
    const [{ Tensor: OrtTensor }, { default: sharp }] = await Promise.all([
      import("onnxruntime-node"),
      import("sharp"),
    ]);
    const pixels = await sharp(photo, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize(INPUT_SIZE, INPUT_SIZE, { fit: "fill" })
      .removeAlpha()
      .toColourspace("srgb")
      .raw()
      .toBuffer()
      .catch(() => {
        throw new BadRequestException("The photo could not be read");
      });

    // From RGBRGB… to RR…GG…BB…, between 0 and 1.
    const area = INPUT_SIZE * INPUT_SIZE;
    const input = new Float32Array(3 * area);
    for (let i = 0; i < area; i += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        input[channel * area + i] = pixels[i * 3 + channel] / 255;
      }
    }
    const shape = [1, 3, INPUT_SIZE, INPUT_SIZE];
    const { logits } = (await session.run({
      pixel_values: new OrtTensor("float32", input, shape),
    })) as { logits: Tensor };
    return readDetections(logits.data as Float32Array, logits.dims[2]);
  }
}
