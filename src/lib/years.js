/**
 * "2024 — 2026" → {2024, 2026}; "2026 — Present" → ends this year, ongoing;
 * "2025" → a single year. Accepts em/en dashes and hyphens.
 */
export function parseYears(year, current = new Date().getFullYear()) {
  const [a, b] = String(year).split(/\s*[—–-]\s*/);
  const start = parseInt(a, 10);
  const ongoing = /present/i.test(b ?? "");
  const end = ongoing ? current : b ? parseInt(b, 10) : start;
  return { start, end, ongoing };
}

/** Titles of every entry still running, in page order — the hero's "Now" line. */
export function nowTitles(bands) {
  return bands
    .flatMap((band) => band.entries)
    .filter((entry) => entry.title && parseYears(entry.year).ongoing)
    .map((entry) => entry.title);
}
