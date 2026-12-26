import { BadRequestException } from "@nestjs/common";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toChatPhoto } from "./chat-photo.js";

function draw(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: "#88aacc" },
  });
}

describe("toChatPhoto", () => {
  it("scales a phone photo down, turns it upright and drops its details", async () => {
    const upload = await draw(2000, 1000)
      .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "35/1 40/1 0/1" } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(upload).metadata()).exif).toBeDefined();

    const { picture, image } = await toChatPhoto(upload);
    expect(image).toEqual({ width: 640, height: 1280 });
    const saved = await sharp(picture).metadata();
    expect(saved).toMatchObject({ format: "webp", width: 640, height: 1280 });
    expect(saved.exif).toBeUndefined();
  });

  it("leaves a small picture at its size", async () => {
    const { image } = await toChatPhoto(await draw(90, 60).png().toBuffer());
    expect(image).toEqual({ width: 90, height: 60 });
  });

  it("keeps a GIF moving", async () => {
    const frames = Buffer.alloc(600 * 300 * 3 * 4);
    frames.forEach((_, index) => {
      frames[index] = Math.floor(index / (600 * 300 * 3)) * 60;
    });
    const upload = await sharp(frames, {
      raw: { width: 600, height: 1200, channels: 3, pageHeight: 300 },
    })
      .gif()
      .toBuffer();

    const { picture, image } = await toChatPhoto(upload);
    expect(image).toEqual({ width: 480, height: 240 });
    expect((await sharp(picture, { animated: true }).metadata()).pages).toBe(4);
  });

  it("refuses files that are not pictures", async () => {
    await expect(
      toChatPhoto(Buffer.from("<html>not a picture</html>")),
    ).rejects.toThrow(BadRequestException);
  });
});
