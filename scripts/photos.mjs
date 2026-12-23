// `npm run photos`: originals in photos/ → committed WebPs in public/assets/orgs/
// plus a dimensions manifest at src/data/photos.json. Originals are never served.
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join, relative, extname } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

export const WIDTHS = [800, 1600];
const INPUTS = new Set([".jpg", ".jpeg", ".png"]);

async function exists(path) {
  return stat(path).then(
    () => true,
    () => false
  );
}

async function listInputs(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listInputs(path)));
    else if (INPUTS.has(extname(entry.name).toLowerCase())) out.push(path);
  }
  return out;
}

/** Resolves to { written, failed }. Never throws for a bad input file. */
export async function run({ src, out, manifest }) {
  const written = [];
  const failed = [];
  if (!(await exists(src))) {
    console.log(`photos: ${src} not found, nothing to do`);
    return { written, failed };
  }

  const dims = (await exists(manifest))
    ? JSON.parse(await readFile(manifest, "utf8"))
    : {};

  for (const file of (await listInputs(src)).sort()) {
    const key = relative(src, file)
      .slice(0, -extname(file).length)
      .split("\\")
      .join("/");
    try {
      // rotate() with no args applies the EXIF orientation, so phone photos
      // come out upright and the measured size is the displayed size.
      const upright = await sharp(file)
        .rotate()
        .toBuffer({ resolveWithObject: true });
      const { width, height } = upright.info;
      if (width < WIDTHS.at(-1)) {
        failed.push({
          key,
          reason: `${width}px wide, needs at least ${WIDTHS.at(-1)}px`,
        });
        continue;
      }
      await mkdir(join(out, key, ".."), { recursive: true });
      for (const w of WIDTHS) {
        // sharp drops all metadata unless asked to keep it.
        await sharp(upright.data)
          .resize({ width: w })
          .webp({ quality: 80 })
          .toFile(join(out, `${key}-${w}.webp`));
        written.push(`${key}-${w}.webp`);
      }
      dims[key] = { width, height };
    } catch (error) {
      failed.push({ key, reason: error.message });
    }
  }

  const sorted = Object.fromEntries(
    Object.keys(dims)
      .sort()
      .map((k) => [k, dims[k]])
  );
  await mkdir(join(manifest, ".."), { recursive: true });
  await writeFile(manifest, JSON.stringify(sorted, null, 2) + "\n");
  return { written, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { written, failed } = await run({
    src: "photos",
    out: "public/assets/orgs",
    manifest: "src/data/photos.json",
  });
  for (const file of written) console.log(`wrote ${file}`);
  for (const { key, reason } of failed)
    console.error(`failed ${key}: ${reason}`);
  process.exitCode = failed.length ? 1 : 0;
}
