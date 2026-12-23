// Which view a URL opens (PRD §7.3). Pure, so the whole table is testable
// without a browser. The hash is only ever compared against known ids.
//
// Returns { view: "world" | "list", scrollTo, target }:
//   scrollTo — a known id the list should scroll to, or null
//   target   — an entry slug the world should open at, or null
export function resolveView({ search, hash, webgl, slugs, sections }) {
  const params = new URLSearchParams(search);
  const raw = hash.replace(/^#/, "");
  const id = safeDecode(raw);
  const isSlug = slugs.includes(id);
  const known = isSlug || sections.includes(id) ? id : null;

  const list = { view: "list", scrollTo: known, target: null };
  if (params.has("list")) return list;
  if (params.has("world")) {
    // Never over missing WebGL.
    return webgl ? { view: "world", scrollTo: null, target: isSlug ? id : null } : list;
  }
  if (raw) return list;
  // The world is the default wherever WebGL works. With reduced motion it
  // opens still (the scout cuts between places instead of swinging).
  return webgl ? { view: "world", scrollTo: null, target: null } : list;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

// WebGL a visitor can actually use: software rendering counts as none. The
// probe context is released at once, since browsers cap live contexts.
export function hasWebGL() {
  try {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
