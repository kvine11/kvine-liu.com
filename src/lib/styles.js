// Class strings shared by several components. The reasoning is §6.3/§6.4 of
// docs/archive/portfolio-revamp-prd-v6-the-walls.md.

// The list's 1120px parchment column, the width the hero and the wall boards
// share, so their edges line up.
export const WIDE =
  "mx-auto w-full max-w-[1120px] rounded-md bg-bg px-6 md:px-12";

// The accent is 1.03:1 against ink, so links are marked by an underline,
// never colour alone.
export const UNDERLINE =
  "underline decoration-accent decoration-1 underline-offset-4";

// A small keycap, for the world's keyboard shortcuts.
export const KEYCAP =
  "inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-divider bg-stone/50 px-0.5 font-label text-sm text-nav";
