// Bundle budget check (PRD §11.1), run after `vite build` as `npm run size`.
// Reads dist/.vite/manifest.json and fails if the lazy world chunk set is
// over budget, missing, or if three.js leaked into the main bundle.
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const WORLD_KEY = "src/world/World.jsx";
const BUDGET_BYTES = 350 * 1024;
// A property three.js keeps through minification. A heuristic, not proof.
const THREE_MARKER = "isWebGLRenderer";

// Every manifest key reachable from `key` through static imports.
function staticSet(manifest, key, seen = new Set()) {
  if (seen.has(key) || !manifest[key]) return seen;
  seen.add(key);
  for (const dep of manifest[key].imports ?? []) staticSet(manifest, dep, seen);
  return seen;
}

export async function checkBundle(distDir) {
  const errors = [];
  const manifest = JSON.parse(
    await readFile(join(distDir, ".vite", "manifest.json"), "utf8")
  );
  const mainKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
  if (!manifest[WORLD_KEY]) errors.push(`no ${WORLD_KEY} entry in the manifest`);
  if (!mainKey) errors.push("no main entry in the manifest");
  if (errors.length) return { ok: false, worldBytes: 0, errors };

  const main = staticSet(manifest, mainKey);
  const world = [...staticSet(manifest, WORLD_KEY)].filter((key) => !main.has(key));

  let worldBytes = 0;
  for (const key of world) {
    const file = manifest[key].file;
    if (file.endsWith(".js")) worldBytes += gzipSync(await readFile(join(distDir, file))).length;
  }
  if (worldBytes > BUDGET_BYTES) {
    errors.push(`world chunk is ${kb(worldBytes)} gzipped, over the ${kb(BUDGET_BYTES)} budget`);
  }

  for (const key of main) {
    const file = manifest[key].file;
    if (!file.endsWith(".js")) continue;
    if ((await readFile(join(distDir, file), "utf8")).includes(THREE_MARKER)) {
      errors.push(`three.js found in the main bundle (${file})`);
    }
  }

  return { ok: errors.length === 0, worldBytes, errors };
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ok, worldBytes, errors } = await checkBundle("dist");
  console.log(`world chunk: ${kb(worldBytes)} gzipped (budget ${kb(BUDGET_BYTES)})`);
  for (const error of errors) console.error(`✗ ${error}`);
  if (!ok) process.exitCode = 1;
}
