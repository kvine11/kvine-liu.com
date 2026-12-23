# Goldfish Annotated Review Report

Status: resolved (round 5, cap). Owner chose "apply fixes, then build". All Majors and nits applied in PRD v6. Issue 2 decided: P1 on branch revamp/p1, reviewed locally before merge/deploy.

**Target:** `docs/portfolio-revamp-prd.md` (v5, full file, 719 lines)

**Round:** 5 of 5 (cap reached). Earlier rounds are in `goldfish_review_report_round1.md` to
`_round4.md`.

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Result:** 0 Blockers from any reviewer, for the first time. 10 Majors remain after merging duplicates,
so the round is not clean.

### Trend across rounds

| Round | Blockers (raw) | Majors (merged) |
|---|---|---|
| 1 | 9 | — |
| 2 | 8 | — |
| 3 | 7 | 15 |
| 4 | 1 | 12 |
| 5 | 0 | 10 |

Every remaining Major has a concrete fix that needs no owner decision except Issue 2.

---

## Open Majors

### Affect P1

| # | Reviewers | Scope | Issue | Proposed fix |
|---|---|---|---|---|
| 1 | structural | §7.2 | The `viewTimelineName` code span is broken by backslash escapes | Use double-backtick delimiters |
| 2 | zoom_out | §11 | P1 ships a third look (parchment, flat stone) that nobody approved for the live site | **Owner decision:** P1 merges but doesn't deploy until P2's `sky-day` ships, or Kevin approves the P1 look as a live state |
| 3 | zoom_out | §7.2, §11 | The 40vh gaps are tied to the phase, not to `sky-day` shipping | The gaps ship only if `sky-day` ships. Otherwise keep `py-16` |
| 4 | implementation_readiness | §8 | `run()` has no return or error contract | `async run() → { written, failed }`. It never throws for narrow files and keeps going. The CLI sets `exitCode` from `failed`, and a missing `src` returns empty lists. The manifest is merged and written sorted |
| 5 | implementation_readiness, design_critic | §5.1, §10 | `Moments` behaviour for a key missing from `photos.json` is undefined, and test case 4 uses a `-2` key | `Moments` omits `width`/`height` when the key is missing. Case 4 mocks `photos.json`. `site-data` also asserts that every manifest key is referenced |
| 6 | implementation_readiness, design_critic | §7.1, §9 | Deleting `[data-theme]` drops the grain's pale-ground values. The walls paint over the grain | The base `.ground-grain` rule becomes `multiply` at 0.05. `wall-face.svg` may carry its own `stitchTiles="stitch"` grain, as the one exception |
| 7 | implementation_readiness | §10 | The EXIF test passes vacuously, because the fixture has no EXIF | The fixtures are written with EXIF (Make plus GPS). Both fixture cases assert that the output has none |

### Affect P2/P3

| # | Reviewers | Scope | Issue | Proposed fix |
|---|---|---|---|---|
| 8 | design_critic, implementation_readiness | §7.3 | The pivot, the lines and the 140px swept box contradict each other | DOM: fixed rest wrapper > `.soldier-figure` (swing) > { body, `.soldier-cape` (idle), `.soldier-lines` }. The lines end at the `transform-origin`, the pivot sits up and to the right inside the gutter, and the 140px box is the hard constraint that the keyframes are tuned to |
| 9 | design_critic, implementation_readiness, zoom_out | §7.1, §9 | The pre-rasterize fallback names no script, no outputs, no loading method and no byte budget | Conditional `scripts/scene.mjs` writes `public/scene/<layer>-{1x,2x}.webp`, which is committed and loaded with `srcset` or `image-set()`. Source SVGs move to `scene-src/`. Budget is ≤ 150 KB per WebP, and the layer is re-checked at the checkpoint |
| 10 | design_critic | §7.1 | On phones, the URL bar resizes the `vh` boxes during scroll, which re-rasterizes the filters | Size the planes in `lvh`. Add a real-device scroll check to P2 |

## Open Nits (all PROPOSE FIX)

- **Markup and formatting:**
  - dusk DOM order: sky-day, sky-dusk, mountains, town
  - `<Wall key band index/>` as a component
  - drop the backticks inside the `text` fence
  - use one style for the bold labels
- **Wording corrections:**
  - "opacity and transforms" in place of "opacity and translate"
  - `StaticSoldier` is always rendered and hidden by CSS inside the gate
- **Contact and the underline:**
  - the underline goes on the label span, with `group-hover`
  - Contact arrows: say yes or no
  - align the Contact label with `lg:-ml-23`
- **Tests:** `data-testid` hooks for the `aria-hidden` checks.
- **Layout rules:**
  - the wall section has no overflow rule
  - add `will-change`, `contain` and `backdrop-filter` to the list of properties that break fixed layers
- **Documentation scope:**
  - widen the TESTING.md row
  - add the Version Control section to the P1 `CLAUDE.md` list
  - state why `PlaceholderEntry` stays
  - state that both soldiers share one figure SVG
- **Old deploys:** note purging them for the host.
- **Declined, cosmetic or already decided:**
  - moving the class strings out of the PRD
  - dropping the manifest in favour of a fixed `aspect-[4/3]`. A portrait photo would be cropped
  - dropping the `-2` tests. They are kept, because the key rule is code
  - one heading style for every moment

## Summary

| Category | Count |
|---|---|
| PROPOSE FIX | 9 Majors (1, 3–10) plus the nits |
| ESCALATE | 1 (Issue 2: does P1 deploy on its own?) |
| CONTEST | 0 |
