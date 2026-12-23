// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";
import sharp from "sharp";
import { bands, profile } from "../src/data/site";
import { slugify } from "../src/lib/slug";
import photoSizes from "../src/data/photos.json";

const ORGS = "public/assets/orgs";
const photos = bands
  .flatMap((band) => band.entries)
  .flatMap((entry) => entry.moments ?? [])
  .flatMap((moment) => moment.photos ?? []);
const keys = new Set(photos.map((photo) => photo.src));
const clips = new Set(photos.filter((photo) => photo.clip).map((photo) => photo.src));

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

// Checks the real site data and the real generated files, so a half-done
// photo add or removal fails CI instead of shipping.
describe("site data", () => {
  it("gives every photo alt text and a manifest entry, and every manifest entry a photo", () => {
    for (const photo of photos) {
      expect(photo.alt?.trim(), photo.src).toBeTruthy();
      expect(photoSizes[photo.src], photo.src).toBeDefined();
    }
    for (const key of Object.keys(photoSizes))
      expect(keys.has(key), key).toBe(true);
  });

  it("has both widths of every photo, with no metadata", async () => {
    for (const key of keys) {
      for (const w of [800, 1600]) {
        const meta = await sharp(join(ORGS, `${key}-${w}.webp`)).metadata();
        expect(meta.width, key).toBe(w);
        expect(meta.exif, key).toBeUndefined();
      }
    }
  });

  it("serves only referenced WebPs and clips from the org photo folder", async () => {
    for (const file of await walk(ORGS)) {
      const known = extname(file) === ".mp4" ? clips : keys;
      const key = file.slice(ORGS.length + 1).replace(/(-(800|1600)\.webp|\.mp4)$/, "");
      expect(known.has(key), `orphan: ${file}`).toBe(true);
    }
  });

  it("has a recording of at most 1.5 MB for every clip", async () => {
    expect(clips.size).toBeGreaterThan(0);
    for (const key of clips) {
      const { size } = await stat(join(ORGS, `${key}.mp4`));
      expect(size, key).toBeGreaterThan(0);
      expect(size, key).toBeLessThan(1.5e6);
    }
  });

  it("ships no raster originals and no reference to the originals or the moodboard", async () => {
    const served = [
      ...(await walk("public")),
      ...(await walk("src")),
      "index.html",
    ];
    for (const file of served) {
      const ext = extname(file).toLowerCase();
      if ([".jpg", ".jpeg", ".png"].includes(ext)) {
        expect(file).toBe("public/apple-touch-icon.png");
      }
      if ([".js", ".jsx", ".css", ".html", ".svg", ".json"].includes(ext)) {
        const text = await readFile(file, "utf8");
        expect(text.includes("docs/moodboard"), file).toBe(false);
        expect(/(^|["'`(\s])\/?photos\//.test(text), file).toBe(false);
        // IP guardrail (PRD §3): no in-world proper nouns from the show.
        expect(text, file).not.toMatch(/\b(paradis|survey corps|wall (maria|rose|sina))\b/i);
      }
    }
  });

  it("gives every titled entry a non-empty, unique slug that no section or travel stop uses", () => {
    const reserved = new Set([...bands.map((band) => band.id), "contact", "start", "board"]);
    const slugs = bands
      .flatMap((band) => band.entries)
      .filter((entry) => entry.title)
      .map((entry) => slugify(entry.title));
    for (const slug of slugs) {
      expect(slug).not.toBe("");
      expect(reserved.has(slug), slug).toBe(false);
    }
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("names only real entries on the Now line", () => {
    const titles = bands.flatMap((band) => band.entries).map((entry) => entry.title);
    for (const title of profile.now) expect(titles).toContain(title);
  });

  it("keeps every ring to at most 8 landmarks", () => {
    for (const band of bands) {
      expect(band.entries.filter((entry) => entry.title).length, band.id).toBeLessThanOrEqual(8);
    }
  });
});
