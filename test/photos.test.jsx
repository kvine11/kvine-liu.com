// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { run } from "../scripts/photos.mjs";

let dir, src, out, manifest;

const image = (width, height) =>
  sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 120, b: 60 },
    },
  });

async function fixture(key, width, height, edit = (img) => img) {
  const path = join(src, `${key}.jpg`);
  await mkdir(join(path, ".."), { recursive: true });
  await edit(image(width, height).jpeg()).toFile(path);
}

const exists = (path) =>
  stat(path).then(
    () => true,
    () => false
  );

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "photos-test-"));
  src = join(dir, "photos");
  out = join(dir, "out");
  manifest = join(dir, "photos.json");
});

afterEach(() => rm(dir, { recursive: true, force: true }));

describe("photos pipeline", () => {
  it("writes both widths with no EXIF and records the size", async () => {
    await fixture("club/event", 2000, 1500, (img) =>
      img.withExif({ IFD0: { Make: "TestCam" }, IFD3: { GPSLatitudeRef: "N" } })
    );
    // The fixture really does carry EXIF, so the strip check isn't vacuous.
    expect(
      (await sharp(join(src, "club/event.jpg")).metadata()).exif
    ).toBeDefined();

    const result = await run({ src, out, manifest });

    expect(result.failed).toEqual([]);
    expect(result.written).toEqual([
      "club/event-800.webp",
      "club/event-1600.webp",
    ]);
    for (const w of [800, 1600]) {
      const meta = await sharp(join(out, `club/event-${w}.webp`)).metadata();
      expect(meta.width).toBe(w);
      expect(meta.exif).toBeUndefined();
    }
    expect(JSON.parse(await readFile(manifest, "utf8"))).toEqual({
      "club/event": { width: 2000, height: 1500 },
    });
  });

  it("rejects a too-narrow original but still processes the others", async () => {
    await fixture("club/small", 1599, 1200);
    await fixture("club/ok", 1600, 1200);

    const result = await run({ src, out, manifest });

    expect(result.failed.map((f) => f.key)).toEqual(["club/small"]);
    expect(await exists(join(out, "club/small-800.webp"))).toBe(false);
    expect(await exists(join(out, "club/ok-1600.webp"))).toBe(true);
  });

  it("turns a phone photo upright and records its upright size", async () => {
    // Stored landscape, tagged "rotate 90°": it displays portrait.
    await fixture("club/phone", 2000, 1700, (img) =>
      img.withMetadata({ orientation: 6 })
    );

    await run({ src, out, manifest });

    const meta = await sharp(join(out, "club/phone-1600.webp")).metadata();
    expect(meta.height).toBeGreaterThan(meta.width);
    expect(meta.exif).toBeUndefined();
    expect(JSON.parse(await readFile(manifest, "utf8"))["club/phone"]).toEqual({
      width: 1700,
      height: 2000,
    });
  });

  it("names a second photo's outputs after its -2 key", async () => {
    await fixture("club/event-2", 1600, 1200);
    const result = await run({ src, out, manifest });
    expect(result.written).toEqual([
      "club/event-2-800.webp",
      "club/event-2-1600.webp",
    ]);
  });

  it("merges into the manifest, keeping keys it didn't process", async () => {
    await writeFile(
      manifest,
      JSON.stringify({ "old/key": { width: 1, height: 1 } })
    );
    await fixture("club/event", 1600, 1200);

    await run({ src, out, manifest });

    expect(Object.keys(JSON.parse(await readFile(manifest, "utf8")))).toEqual([
      "club/event",
      "old/key",
    ]);
  });

  it("does nothing and deletes nothing when there is no photos folder", async () => {
    await mkdir(out, { recursive: true });
    await writeFile(join(out, "keep.webp"), "x");
    await writeFile(manifest, "{}\n");

    expect(await run({ src, out, manifest })).toEqual({
      written: [],
      failed: [],
    });
    expect(await exists(join(out, "keep.webp"))).toBe(true);
    expect(await readFile(manifest, "utf8")).toBe("{}\n");
  });
});
