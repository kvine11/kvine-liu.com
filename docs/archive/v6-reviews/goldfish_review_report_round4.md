# Goldfish Annotated Review Report

Status: resolved (round 4). Applied all 13 PROPOSE FIX items and the accepted nits in PRD v5.

**Target:** `docs/portfolio-revamp-prd.md` (full file, 642 lines at review time)

**Round:** 4 of up to 5. Earlier rounds are in `goldfish_review_report_round1.md` to `_round3.md`.

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

Raw counts were 1 Blocker, 20 Majors and 23 Nits. After merging duplicates, 14 issues remain.

**This round is not clean**, because one Blocker and several Majors are still open.

### Trend across rounds

| Round | Blockers (raw) |
|---|---|
| 1 | 9 |
| 2 | 8 |
| 3 | 7 |
| 4 | 1 |

Two of the four reviewers (structural, design_critic) found no Blockers this round. Every Major is
now about the geometry of a component or a pipeline edge case. None are about missing sections or
contradictory decisions.

**Cap note:** round 5 is the cap. Convergence needs two clean rounds in a row, so the loop will reach
the cap even if round 5 is clean.

---

## Prioritized Findings & AI Suggestions

### [Issue 1] [implementation_readiness, structural, design_critic, zoom_out] - Severity: Blocker
*   **Affected Scope:** §7.2, §7.3 static soldier, §9 tree and file table
*   **Discrepancy Description:** `Walls.jsx` is listed for P1 only, but P2 and P3 also change it.
    - P2 adds the wall backgrounds.
    - P3 adds the per-band `view-timeline` names.
    - The static soldier's home is contradictory: it is mounted from App, drawn under Walls, and
      positioned against the Experience plaque. That position would need JS.
*   **Rationale:** An implementer held to the file allowlist can't do P2 or P3.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - Make the `Walls.jsx` phases P1, P2 and P3, each with its change.
    - `Soldier.jsx` exports a default `Soldier` (fixed, mounted in App) and a named `StaticSoldier`.
    - `Wall` renders `StaticSoldier` for the **first** wall, `index === 0`, not by band id. That way
      Walls has no special case for a particular band.
    - `StaticSoldier` sits `absolute` against the plaque wrapper (`relative`), standing on the band's
      top edge above the plaque's right corner. Its offsets are *starting values*.
    - The timeline name is set as an inline style: `viewTimelineName: \`--wall-${band.id}\``.

### [Issue 2] [implementation_readiness, design_critic, structural] - Severity: Major
*   **Affected Scope:** §6.3, §7.2 board width
*   **Discrepancy Description:** An 840px board with today's `px-16` and `lg:-ml-23` leaves the
    numbers 28px outside the panel, on stone, where label text measures 4.1:1. "Padded per §6.3"
    points at no value.
*   **Rationale:** The board can't be both 840px wide and cover the hanging numbers.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** This applies design_critic's option of matching padding on the hero and the
    board. It keeps titles aligned with the hero text and keeps the 840px cap, so the gutter math
    doesn't change.
*   ***Proposed Edit:***
    - Every parchment panel (NavBar, Hero, board, Contact) is `mx-auto max-w-[840px] px-6 md:px-16
      lg:pl-28 lg:pr-16`.
    - The numbers hang 92px into a 112px left padding, so they land 20px inside the parchment.
    - Hero and board share the same left padding, so titles still line up with the hero text.

### [Issue 3] [zoom_out, design_critic, implementation_readiness] - Severity: Major
*   **Affected Scope:** §7.1 scene table
*   **Discrepancy Description:** Bottom-anchored planes translating upward open an empty band at the
    bottom of the viewport. By the end of the page there are 15vh and 35vh of bare sky under the
    mountains and the town.
*   **Rationale:** This is a mechanism defect, not a starting value to tune later.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. I got the direction backwards.
*   ***Proposed Edit:***
    - Planes are `fixed; bottom: 0; height: 100vh`, with `object-fit: cover; object-position: bottom`
      (SVG `preserveAspectRatio="xMidYMax slice"`).
    - Parallax runs from `translate: 0 15vh` (mountains) and `0 35vh` (town) to `0 0`. The town rises
      as you go deeper into the page, and the sky shows above it.
    - The static state is `translate: 0 0`, flush with the bottom.
    - No oversizing is needed.

### [Issue 4] [zoom_out] - Severity: Major
*   **Affected Scope:** §7.3 composition, §13 soldier row
*   **Discrepancy Description:** Each arc now ends where it started, and the arcs never overlap.
    Under the default `fill-mode: none`, an animation outside its range has no effect. So three
    animations on a single element don't conflict, and the nested `leg` tree isn't needed. The §13
    claim "three animations on one element overwrite each other" was true for the old cumulative
    design and is wrong for this one.
*   **Rationale:** The nested wrappers add complexity they don't need.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid under the CSS animation model.
*   ***Proposed Edit:***
    - One figure element carries `animation-name: swing, swing, swing`,
      `animation-timeline: --wall-experience, --wall-work, --wall-orgs`, and one shared range.
    - One `lines` element carries `lines-on, lines-on, lines-on` on the same three timelines.
    - Verify this in Chrome at the start of P3. If a browser misbehaves, fall back to the nested
      wrappers, and keep them recorded in §13 as that fallback.
    - Add `transform-origin` at the lines' anchor point above the figure, so it swings as a pendulum
      instead of spinning (*starting value* `50% -150%`).

### [Issue 5] [zoom_out] - Severity: Major
*   **Affected Scope:** §7.2 App markup, §9 `Ground.jsx` delete, `Scene.jsx` new
*   **Discrepancy Description:** `Ground.jsx` already is the wrapper the PRD rebuilds by hand:
    `relative isolate`, a fixed `aria-hidden` layer, and a `z-10` content layer. Its `.ground-grain`
    already contains an `feTurbulence` grain tile.
*   **Rationale:** The plan duplicates code the repo already has.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Verified in `Ground.jsx` and `index.css`.
*   ***Proposed Edit:***
    - **P1:** strip `Ground` down to the wrapper. Remove the drift and cursor layers and the rAF
      loop, and keep the grain as one static overlay with no step animation.
    - **P2:** add the scene planes inside it. No `Scene.jsx`.
    - **Grain:** comes from the shared overlay, not from each SVG. That helps the per-file budget.
    - **Stacking:** Ground layers at `z-0`, content at `z-10`, the fixed soldier at `z-20`.
    - **`<main>`:** stays around Hero and Walls.

### [Issue 6] [zoom_out, design_critic] - Severity: Major
*   **Affected Scope:** §7.2 open sky, §11 P1
*   **Discrepancy Description:** P1 ships four 40vh gaps before any sky exists, which is about 160vh
    of blank parchment. On top of that, a `bg-stone` plaque on a `bg-stone` wall is invisible.
*   **Rationale:** P1 is "shippable on its own", but this would make the page worse than today's.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - P1 uses ordinary `py-16` spacing between bands. The 40vh gaps arrive in P2, with the sky.
    - The P1 plaque gets a `border border-divider` edge, which is dropped in P2.

### [Issue 7] [design_critic, zoom_out] - Severity: Major
*   **Affected Scope:** §7.3 rest pose, §7.4 gate, §14 risk row
*   **Discrepancy Description:** `100vw` includes a classic scrollbar, so the real gutter at 1100px
    is about 122px. The arc apex reaches about 125px before rotation is added. The grapple lines have
    no geometry, and "above the wall bands" puts the soldier above every panel.
*   **Rationale:** The "never overlaps a panel" guarantee doesn't hold.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - Raise the motion gate to `min-width: 1200px`. The real gutter is then 165px or more with a
      scrollbar.
    - The soldier's swept box (figure, arc and rotation) must stay within 140px. The lines aim up and
      to the right, and never cross the gutter's inner edge.
    - Change the risk check to: at 1200px, with a classic scrollbar, the apex and lines don't touch
      a panel.

### [Issue 8] [design_critic] - Severity: Major
*   **Affected Scope:** §7.1 performance, §13 scene row
*   **Discrepancy Description:** A 60 KB byte budget doesn't measure filter raster cost, which grows
    with pixels and DPR. A full-viewport filtered `<img>` can also become the LCP element. The mobile
    Lighthouse run misses the desktop path. And "SVG source, pre-rasterized with `sharp`" is never
    evaluated as an alternative.
*   **Rationale:** The mitigation measures the wrong thing.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - **Budget:** scene first paint under 300ms on a 4× CPU throttle (manual check in the
      Performance panel), plus a desktop Lighthouse run at 1200px. The 60 KB per-file limit becomes a
      `site-data` assertion, not a Lighthouse check.
    - **§13:** add "author in SVG, rasterize offline to WebP 1×/2× with `sharp`" as the **named
      fallback** if P2 misses its raster budget. It costs bytes but removes client filter cost
      entirely, Safari included.

### [Issue 9] [implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §8 `photos.mjs`, §10 dimension check
*   **Discrepancy Description:** Phone photos carry an EXIF orientation tag. Stripping metadata
    without auto-orienting first ships portrait photos sideways, prints swapped dimensions, and the
    aspect test still passes because both sides are wrong the same way.
*   **Rationale:** The first new phone photo would break.
*   ***AI Suggestion:*** PROPOSE FIX (with Issue 10)
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Pipeline order is `sharp(input).rotate()` (auto-orient), then resize, then
    encode, with metadata stripped. All dimensions are post-orientation.

### [Issue 10] [zoom_out] - Severity: Major
*   **Affected Scope:** §1 step 3, §5.1 `width`/`height`, §8, §10 aspect test
*   **Discrepancy Description:** The workflow prints the dimensions, has Kevin paste them into
    `site.js`, and then uses a test to catch paste mistakes. That is a manual step plus a guard for
    the manual step.
*   **Rationale:** The standard asks for a structural fix rather than a workaround.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. It also closes the dimension half of Issue 9.
*   ***Proposed Edit:***
    - `npm run photos` writes `src/data/photos.json`, a key → `{width, height}` map taken
      post-orientation from the output. The file is committed.
    - `Moments` reads it by `src` key, and photo data drops `width` and `height`.
    - `site-data` asserts that every photo key has a manifest entry.
    - Drop the aspect-ratio test.

### [Issue 11] [implementation_readiness] - Severity: Major
*   **Affected Scope:** §8, §10
*   **Discrepancy Description:** The branches in `photos.mjs` have no tests: too-narrow input, a
    missing `photos/` folder, overwriting, the `-2` suffix. The script isn't injectable, so a test
    would write into the real `public/`.
*   **Rationale:** The standard requires edge-case tests.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - `scripts/photos.mjs` exports `run({ src, out, manifest })`, and the CLI calls it with the real
      paths.
    - New `test/photos.test.jsx` (`@vitest-environment node`) runs on generated fixtures in a temp
      directory and covers:
      - a 1599px input: non-zero result, nothing written
      - a missing source: exits 0, outputs untouched
      - a 2000px input: both widths, no EXIF, correct manifest entry
      - an input with an orientation tag: the output is upright and the manifest is post-rotation
      - a `-2` key: correct output names

### [Issue 12] [implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §1 first success criterion, §10
*   **Discrepancy Description:**
    - The top success criterion is checked only by hand.
    - `Scene` and `Soldier` have no tests at all.
    - No test checks that the nav anchors resolve, even though `#research` is removed and
      `#experience` and `#orgs` are new.
*   **Rationale:** P2 and P3 could pass CI with a broken App or a soldier that isn't `aria-hidden`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid and cheap: `Reveal` already defaults to shown in jsdom.
*   ***Proposed Edit:***
    - New `test/App.test.jsx` renders `<App/>` with the real data and asserts:
      - every titled entry and every moment title is present
      - each `navLinks` href resolves to a rendered id
    - Extended in P2: Ground's scene layer is `aria-hidden`.
    - Extended in P3: both soldiers are `aria-hidden`.

### [Issue 13] [implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §7.2 Moments
*   **Discrepancy Description:** "Each moment is an `<h4>`" contradicts "a title-only moment renders
    as a mono label row". The wrapper and spacing aren't given.
*   **Rationale:** This decides the heading outline and how the tests query moments.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - Wrapper: `<div class="mt-6 flex flex-col gap-6">`.
    - Each moment always has an `<h4>`. It uses the mono `text-label` style when the moment has no
      caption and no photos, and `text-[15px] text-ink` otherwise.
    - Then an optional caption `<p>` and an optional photo grid.
    - Tests query moments by role: heading, level 4.

### [Issue 14] Nits (merged) - Severity: Nit
*   ***AI Suggestion:*** PROPOSE FIX for the items below; DECLINE where marked.
*   **Fix:**
    - **Motion rules (§7.4):** headings' ancestors use `overflow: clip`, never `hidden`. No
      `transform` or `filter` on any ancestor of the fixed layers.
    - **`sky-dusk` host:** an empty `div` inside Ground, added in P3.
    - **Leak scan:**
      - Scan `.js/.jsx/.css/.html/.svg` files.
      - Match the path segments `/photos/` and `docs/moodboard`.
      - `public/` holds no `.jpg/.jpeg/.png` other than `apple-touch-icon.png`.
    - **Small values:**
      - EXIF check: `metadata().exif === undefined`.
      - Carved `text-shadow`: marked as a *starting value* (`0 1px 0 rgb(255 255 255 / 0.35)`).
      - `--font-display` fallback: `"Cinzel", Georgia, serif`.
      - Scene `<img>` elements get `alt=""`.
    - **Cleanup:**
      - The NavBar hairline is deleted along with the toggle.
      - The factual part of the `CLAUDE.md` "Scroll Reveal" fix moves to P1.
    - **Wording:**
      - Add one sentence explaining why `now: false` exists (it guards against a future
        "— Present" org year).
      - §1 three-step wording: "edit `site.js`; for a photo, also steps 2–3".
      - Give the composition fence a language.
      - Add an explicit "(§7.1)" cross-reference.
*   **DECLINED:**
    - Moving class strings out of the PRD. implementation_readiness needs them, so they stay.
    - Moving Non-goals next to §1. The cross-reference already works.

---

## Summary

| Category | Count | Issues |
|---|---|---|
| PROPOSE FIX | 13 | 1–13, plus the nits in 14 |
| ESCALATE | 0 | none |
| CONTEST | 0 | none |
| DECLINE | part of 14 | class-string altitude, placement of Non-goals |
