# Goldfish Annotated Review Report

Status: resolved (round 1). Decisions: orgs out of the Now line; switch removed; painted look; consent confirmed. All 17 PROPOSE FIX items applied in PRD v2.

**Target:** `docs/portfolio-revamp-prd.md` (full file, 314 lines at review time)
**Round:** 1 of up to 5
**Reviewers:** design_critic (feature-spec), structural (feature-spec), zoom_out (zoom-out),
implementation_readiness (implementation-readiness). All four completed.

Raw counts were 9 Blockers, 32 Majors and 30 Nits. Many of those are the same issue
raised by more than one reviewer. After merging duplicates, 21 issues remain, listed
below by severity. IDs are `<reviewer>-1-<n>`.

**The round is not clean**, because Blockers and Majors are still open.

---

## Prioritized Findings & AI Suggestions

### [Issue 1] [`implementation_readiness`, `zoom_out`, `design_critic`, `structural`] - Severity: Blocker
*   **Affected Scope:** [Lines 132-158](docs/portfolio-revamp-prd.md#L132-L158) (§5.4 Data shape)
*   **Discrepancy Description:** The proposed `walls` export renames `bands` and gives the orgs
    wall `orgs` instead of `entries`. Two places would crash: `nowTitles` in `src/lib/years.js`
    (it calls `bands.flatMap(b => b.entries)` and then reads `entry.title` on `undefined`, so the
    hero crashes) and `Projects.jsx` (`band.entries.map`). The section also says "extend, don't
    replace", but the example does replace it.
*   **Rationale:** Two shapes in one array force a branch in every consumer, which breaks the
    data-driven contract.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Checked against `src/lib/years.js:14-18` and `Projects.jsx`. This is a real
    crash. Zoom-out's simpler model reuses `ProjectEntry` unchanged.
*   ***Proposed Edit:***
    *   Location: §5.4
    *   Change: Keep the `bands` export, and keep `entries` on every band. Three bands:
        `experience`, `work`, `orgs`. An org is an entry: `overview` → `description`,
        `skills` → `tags`, `role` → `meta`; `year` and `href` stay as they are. Add one optional
        field, `moments: [{ title, caption?, photos?: [...] }]`. `nowTitles` and the numbering stay
        as they are. The only new UI is the moments strip. Add a regression test that a band whose
        entries have `moments` doesn't break `nowTitles`. Whether orgs appear in the Now line is
        Issue 3.

### [Issue 2] [`implementation_readiness`, `zoom_out`, `design_critic`, `structural`] - Severity: Blocker
*   **Affected Scope:** [Lines 32-33, 119-120, 148-150, 240-262, 293](docs/portfolio-revamp-prd.md#L240-L262) (§2, §5.3, §5.4, §7)
*   **Discrepancy Description:** The photo pipeline disagrees with itself:
    - The §2 row and the Q11 note still say `public/assets/`.
    - The example uses a GRC photo, but GRC has none.
    - The example's `beli-1.webp` matches neither `<moment>-<width>` nor `srcset`.
    - The naming allows only one photo per moment.
    - `sharp` isn't a dependency.
    - It's unstated whether outputs are committed and whether the build runs the script.
    - The data has no width or height, so the "no layout shift" promise can't be met.
    - The "file drop only" success criterion is false, because a script also has to run.
*   **Rationale:** A builder can't write a photo entry or ship the photos as specified.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** These are factual contradictions inside the document.
*   ***Proposed Edit:***
    *   Location: §2 row, §5.4 example, §7, §1 success criteria, Q11
    *   Change:
        - Data stores a source key plus dimensions:
          `{ src: "dsp/banquet", width: 2048, height: 1536, alt: "..." }`. The component builds
          `/assets/orgs/dsp/banquet-800.webp 800w, ...-1600.webp 1600w`.
        - Originals are `photos/<org>/<moment>[-<n>].<ext>`.
        - `npm run photos` (`scripts/photos.mjs`, with `sharp` as a **devDependency**) writes the
          `.webp` files.
        - The generated `.webp` files **are committed**, so the build host needs no `sharp` and
          `npm run build` is unchanged.
        - The success criterion becomes "`site.js` edit + file drop + `npm run photos`".
        - Fix the §2 row and Q11 to point at `photos/`.
        - Change the example to DSP Banquet.

### [Issue 3] [`zoom_out`, `design_critic`, `implementation_readiness`] - Severity: Blocker (decision)
*   **Affected Scope:** [Lines 59-62, 143](docs/portfolio-revamp-prd.md#L59-L62) (§4 Hero / Now line)
*   **Discrepancy Description:** If orgs are entries, an org whose `year` runs to "Present" joins
    the hero's derived Now line ("Now: Job Agent, BruinPlan, ARIA, GRC, DSP..."). The PRD doesn't
    say whether that's intended.
*   **Rationale:** Either answer is cheap; leaving it unstated is not.
*   ***AI Suggestion:*** ESCALATE
*   ***Justification:*** This is the owner's taste call. No file can answer it. *Recommendation:*
    leave memberships out of the Now line. It should name what you're building, not every club
    you belong to. Implement it as `nowTitles` skipping any band with `now: false`.
*   ***Proposed Edit:***
    *   Location: §4 and §5.4
    *   Change: Pending your answer.

### [Issue 4] [`implementation_readiness`, `zoom_out`, `design_critic`] - Severity: Blocker (decision)
*   **Affected Scope:** [Lines 166-169, 188-198, 215-217, Q9](docs/portfolio-revamp-prd.md#L188-L198) (§6.0 palette, theme)
*   **Discrepancy Description:** The page has two day/dusk axes: the sky changes with scroll, and Q9
    keeps a manual toggle. Nobody says how they combine.
    - In dusk the ground is Charcoal, and the Forest accent on Charcoal is about **1.03:1**, so
      links would be invisible.
    - Forest is both the heading colour and the link colour, which breaks the "colour means
      clickable" rule.
    - The current toggle (`aria-label="Cream mode"`, `data-theme="light"`, the stored key)
      doesn't map to day/dusk.
*   **Rationale:** You can't write the theme tokens until this is settled.
*   ***AI Suggestion:*** ESCALATE (drop or keep the toggle) + PROPOSE FIX (accent and headings)
*   ***Justification:*** Keeping the toggle was a default I chose (Q9), not your decision, so it's
    open. *Recommendation:* **drop the toggle.** The scroll-driven sky already tells the
    day-to-dusk story. Notice boards stay parchment, so Forest links stay at about 9.9:1
    everywhere. Removing the toggle also deletes `ThemeToggle`, the inline theme script and their
    tests.
*   ***Proposed Edit:***
    *   Location: §6.0 rule 6, §6.1, Q9
    *   Change: Headings use Charcoal, and Forest is used only for links. Text sits only on
        parchment, which the PRD states. Toggle: pending your answer.

### [Issue 5] [`structural`, `design_critic`] - Severity: Blocker
*   **Affected Scope:** whole document
*   **Discrepancy Description:** There is no "Alternatives considered" section, which the standard
    requires (pass/fail). These choices are made without any rejected option or trade-off:
    - native CSS scroll timelines vs GSAP/Motion
    - an inline SVG scene vs raster plates, canvas or Lottie
    - an SVG/CSS soldier rig vs a sprite sheet or Lottie
    - a `sharp` script vs a Vite image plugin
    - a custom lightbox vs `<dialog>`
    - a scroll-linked swing vs a per-wall triggered swing
*   **Rationale:** The feature-spec Alternatives Rule.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** The finding is valid. A human reader also benefits, because it shows why
    there's no GSAP.
*   ***Proposed Edit:***
    *   Location: new §9 "Alternatives considered", after the Tech section
    *   Change: A table with the choice, the options rejected, and why. Each row gives a concrete
        trade-off: bundle KB, Firefox support, authoring cost, accessibility.

### [Issue 6] [`structural`, `design_critic`] - Severity: Blocker
*   **Affected Scope:** whole document
*   **Discrepancy Description:** There is no Risks & Mitigations section. Risks are scattered
    (IP, consent, EXIF, deploying the moodboard, Firefox, performance). These are never raised:
    scroll jank on low-end phones, the theme hurting the recruiter's 30-second scan, the
    14.6 MB PNG entering git history, and dusk contrast.
*   **Rationale:** The standard requires failure modes, each with a mitigation.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: new section "Risks & mitigations"
    *   Change: A table with the risk, its impact, the mitigation, and the check that proves it.

### [Issue 7] [`implementation_readiness`, `structural`, `design_critic`] - Severity: Blocker
*   **Affected Scope:** §8 Tech, whole document
*   **Discrepancy Description:** There is no list of files to create, change or delete, and no
    component architecture. The PRD doesn't say:
    - which components are new (Wall, NoticeBoard, Scene, Soldier, Moments, Lightbox)
    - which are reused (`ProjectEntry`, `Reveal`, `FadingRule`)
    - which are deleted (`Ground`, `BandHeading`?, `PlaceholderEntry`?, `bbq-ink.svg`)
    - whether the scene and soldier are `fixed` or in-flow
    - how full-width walls sit with the 840px container and the `lg:-ml-23` hanging numbers
    - the changes to `index.html`, `index.css`, `NavBar` and `.gitignore`
*   **Rationale:** A builder has no write allowlist and no component tree to work from.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. It also resolves several smaller Majors.
*   ***Proposed Edit:***
    *   Location: new section "Architecture & files"
    *   Change:
        - A component tree.
        - The scene is `position: fixed`, `aria-hidden`, `pointer-events-none`, like `Ground`
          today. Walls are full-bleed bands, and notice-board content stays in the 840px
          container with the hanging numbers kept.
        - A path / action / one-line table covering every file.

### [Issue 8] [`implementation_readiness`, `zoom_out`] - Severity: Blocker
*   **Affected Scope:** whole document
*   **Discrepancy Description:** There are no phases. Data, orgs, photos, the lightbox, the theme,
    the scene, the soldier and the `CLAUDE.md` rewrite all land as one drop. The only hard
    success criterion (a recruiter scanning in 30 seconds) depends on none of the scene work.
*   **Rationale:** Content updates would wait on the hardest animation work.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. It doesn't cut the theme, only orders it.
*   ***Proposed Edit:***
    *   Location: new section "Delivery phases"
    *   Change: Each phase ends with "`npm test` and `npm run build` pass".
        - **P1:** data shape + Experience/Orgs content + moments/photos on static walls and
          notice boards. This is also the reduced-motion and mobile version.
        - **P2:** palette, Cinzel, the sky gradient and the static scene layers.
        - **P3:** the soldier and the scroll swing.
        - **P4:** the `CLAUDE.md` rewrite.

### [Issue 9] [`implementation_readiness`, `zoom_out`, `design_critic`, `structural`] - Severity: Major
*   **Affected Scope:** [Lines 223-238, 264-270](docs/portfolio-revamp-prd.md#L264-L270) (§6.2, §6.3, §8)
*   **Discrepancy Description:** Three problems with motion and fallbacks:
    - The fallback contradicts itself: it says "IntersectionObserver fallback" and then says
      Firefox gets the reduced-motion version.
    - No feature detection is specified, and the Safari 26 claim isn't cited.
    - The global reduced-motion rule (`index.css` L68-80) shortens durations. That probably
      doesn't stop animations driven by `animation-timeline`.
    - The idle cape sway needs scroll-stop detection, and reduced motion doesn't turn it off.
    - The scroll-to-pendulum mapping isn't specified.
*   **Rationale:** The implementer would have to invent the motion contract.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. Zoom-out flagged its own CSS point as untested reasoning, and I agree.
    It gets verified in the browser during P3.
*   ***Proposed Edit:***
    *   Location: §6.2, §6.3, §8
    *   Change:
        - Every scene and soldier animation is declared only inside
          `@supports (animation-timeline: view()) and @media (prefers-reduced-motion: no-preference)`.
        - Outside that, a static resting pose. No IntersectionObserver fallback, and no JS scroll
          code at all.
        - The swing is one `view()` timeline per wall: the arc runs over 0-70% of the wall
          crossing, then a hang.
        - Cape sway is a CSS loop gated the same way. There's no "scroll stopped" detection.
        - Cite MDN/caniuse with a date, checked when we build.

### [Issue 10] [`implementation_readiness`, `zoom_out`, `design_critic`, `structural`] - Severity: Major
*   **Affected Scope:** [Lines 275-283](docs/portfolio-revamp-prd.md#L275-L283) (§9 Testing)
*   **Discrepancy Description:** Several promises have no test, or can't be tested as written:
    - "Missing alt fails a test" can't work with mocked data (TESTING.md mocks `site.js`).
    - Nothing checks "no `docs/` or `photos/` references", EXIF stripping, link contrast, the
      `nowTitles` regression or the performance budget.
    - It doesn't name which existing tests change.
    - jsdom has no `matchMedia`, so mocking is needed.
*   **Rationale:** The highest-stakes promises are untested.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: §9
    *   Change:
        - Add `test/site-data.test.js`, which imports the **real** `site.js` and asserts:
          - every photo has a non-empty `alt`, its `width`/`height`, and `consent: true` (Issue 13)
          - no `src` starts with `docs/` or `photos/`
          - each derived `.webp` exists in `public/`
        - Name `test/Projects.test.jsx` and `test/years.test.jsx` as the tests to update.
        - Add the `nowTitles` regression test.
        - Mock `matchMedia` in `test/setup.js`.
        - Contrast: a test of the token pairs in the palette table.
        - Performance: a manual Lighthouse mobile run before deploy (not in CI).

### [Issue 11] [`zoom_out`, `design_critic`, `implementation_readiness`] - Severity: Major
*   **Affected Scope:** [Lines 228-229](docs/portfolio-revamp-prd.md#L228-L229) (§6.2)
*   **Discrepancy Description:** "Swap in commissioned art later without code changes" has no
    rig contract: no part ids, pivots or viewBox. It's also speculative, and it pushes the
    first version toward an abstraction.
*   **Rationale:** YAGNI, and as written it can't be met.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. You haven't commissioned any art.
*   ***Proposed Edit:***
    *   Location: §6.2
    *   Change: Delete the swap guarantee. Replacing the SVG later is a code change, and that's
        fine.

### [Issue 12] [`design_critic`] - Severity: Major (decision)
*   **Affected Scope:** [Lines 166-169, 209-211, 271-272](docs/portfolio-revamp-prd.md#L209-L211) (§6.0, §6.1, §8)
*   **Discrepancy Description:** Six of the eight moodboard images are dense painted rasters
    (god rays, haze, foliage). Flat inline-SVG plates will read as vector illustration, not
    painting. Detailed inline SVG also counts against the 150 KB JS budget, and that budget
    names no way to measure it.
*   **Rationale:** The look the PRD promises and the technique it names don't match.
*   ***AI Suggestion:*** ESCALATE
*   ***Justification:*** This is your call on taste. The painterly route needs painted raster
    art. We have none, and the moodboard images can't be shipped (IP). *Recommendation:*
    **a flat graphic interpretation.** Vector layers take the moodboard's light, palette and
    scale, plus a CSS haze gradient and the existing grain texture to soften them. Say that
    explicitly. The SVG goes in `public/` as static files, not in the JS bundle.
*   ***Proposed Edit:***
    *   Location: §6.0 rule 1, §6.1, §8
    *   Change: Pending your answer.

### [Issue 13] [`design_critic`] - Severity: Major
*   **Affected Scope:** [Lines 261-262, Q12](docs/portfolio-revamp-prd.md#L261-L262) (§7)
*   **Discrepancy Description:** "Confirm consent before deploy, not before build" assumes
    deploy is a separate step. The PRD never describes how the site is hosted or deployed. If
    pushing to `main` auto-deploys (your routine is to commit to main and push), then building
    on main *is* deploying.
*   **Rationale:** Photos of people could go public before they agree.
*   ***AI Suggestion:*** PROPOSE FIX + ESCALATE (where it's hosted)
*   ***Justification:*** The gate can be enforced in data no matter how it's hosted. Where the
    site is hosted isn't in any file I can see. `dist/` exists locally and the remote is
    `kvine-liu.com.git`.
*   ***Proposed Edit:***
    *   Location: §7, Q12
    *   Change: Each photo carries `consent: true`, and the data test (Issue 10) fails the build
        on any photo without it. All three DSP photos start as `consent: false`, so they render
        nothing until you flip them. Hosting: pending your answer.

### [Issue 14] [`implementation_readiness`] - Severity: Major
*   **Affected Scope:** [Lines 100-130](docs/portfolio-revamp-prd.md#L100-L130) (§5.3)
*   **Discrepancy Description:** The org records can't be typed in as data:
    - Only GRC has an `href`.
    - The overviews mix quotes and paraphrase.
    - Is "Technology Committee" UBS's name or the role?
    - DSP has no skills.
    - It's undefined how a title-only moment renders.
    - The DevX → BruinPlan link has no field, and entries have no anchor ids.
*   **Rationale:** The builder would be inventing copy and fields.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid, and inside your "use the defaults" instruction.
*   ***Proposed Edit:***
    *   Location: §5.3
    *   Change: Write the exact entry objects for all four orgs:
        - Titles: "Global Research & Consulting", "Undergraduate Business Society", "Delta Sigma
          Pi", "UCLA DevX".
        - `meta`: "Technology Committee" for UBS.
        - Exact `description` strings and all four `href`s.
        - DSP: `tags` left out (no chip row).
        - Title-only moments render as a mono label row.
        - Entries get an optional `id`, so DevX can carry
          `links: [{ label: "BruinPlan", href: "#bruinplan" }]`.

### [Issue 15] [`implementation_readiness`, `design_critic`] - Severity: Major
*   **Affected Scope:** [Lines 81-86, 299-303](docs/portfolio-revamp-prd.md#L81-L86) (§5.1)
*   **Discrepancy Description:** The Experience entries are inconsistent:
    - ProbatAI's year is written "Incoming Winter 2027" in one place and "Incoming · Winter 2027"
      in another, and it's unclear whether that goes in `year` or `meta`.
    - Rove Miles's year and tags aren't stated.
    - FRC is labelled "Unchanged" but moves band.
*   **Rationale:** Small, but the builder would be guessing.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: §5.1
    *   Change:
        - ProbatAI: `year: "Winter 2027"`, `meta: "ProbatAI · Incoming"`, no description until
          Q3 is answered.
        - Rove Miles: `year: "2025"` and its tags carried over.
        - FRC: "copy unchanged; moves from Projects to Experience".

### [Issue 16] [`implementation_readiness`, `zoom_out`, `design_critic`] - Severity: Major
*   **Affected Scope:** [Lines 259-260, 282](docs/portfolio-revamp-prd.md#L259-L260) (§7 lightbox)
*   **Discrepancy Description:** The lightbox is underspecified: whether it's native or custom,
    the scope and wrapping of the arrow keys, the close button, the caption, scroll lock, and
    which image width it loads. Every moment has exactly one photo today, so the arrows have
    nothing to navigate.
*   **Rationale:** It's underspecified, and part of it isn't needed yet.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: §7
    *   Change: Native `<dialog>` with `showModal()`, which handles Esc, the inert background and
        focus return. It has a "Close" button, loads the 1600w image, and shows the caption. No
        arrows until a moment has two photos. Tests: opens, Esc closes, focus returns.

### [Issue 17] [`implementation_readiness`] - Severity: Major
*   **Affected Scope:** [Lines 35-37](docs/portfolio-revamp-prd.md#L35-L37) (§2)
*   **Discrepancy Description:** The `CLAUDE.md` rewrite has no scope. Almost every section
    conflicts with the new direction: Design System, Theme, The Ground, The BBQ Logo, Layout
    Notes and Next Steps.
*   **Rationale:** A half-updated guide is exactly the risk the PRD names.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: §2 (or the P4 phase)
    *   Change: A list of each `CLAUDE.md` section marked rewrite, delete or keep:
        - Keep: Commands, Version Control, Testing, Skill routing.
        - Rewrite: Overview, Project Structure, Design System, Layout, Scroll Reveal.
        - Delete: The Ground, The BBQ Logo, Theme (if the toggle is dropped).

### [Issue 18] [`implementation_readiness`] - Severity: Major
*   **Affected Scope:** [Lines 119-120](docs/portfolio-revamp-prd.md#L119-L120) (§5.3 DSP)
*   **Discrepancy Description:** Alt text is required, but the three DSP photos have none
    written.
*   **Rationale:** Alt text is copy someone has to write.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** I've seen two of the photos. I couldn't preview Ami Social at full size.
*   ***Proposed Edit:***
    *   Location: §5.3
    *   Change:
        - Banquet: "Delta Sigma Pi members in formal wear on a curved staircase at banquet".
        - Santa Monica: "Eight Delta Sigma Pi brothers arm in arm on the beach at Santa Monica".
        - Ami Social: drafted at build time.
        - Kevin approves all three.

### [Issue 19] [`structural`, `zoom_out`, `design_critic`, `implementation_readiness`] - Severity: Major
*   **Affected Scope:** [Lines 207-217, 169, 273](docs/portfolio-revamp-prd.md#L207-L217) (§6.1)
*   **Discrepancy Description:** §6.1 repeats §6.0 and has drifted from it. The layers differ
    ("foreground posts" vs "grass and flowers"). The palette uses "olive drab" and "stone grey",
    which aren't in the table. The `Ground` replacement is stated twice.
*   **Rationale:** There are two sources of truth for the same thing.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    *   Location: §6.1
    *   Change: Cut §6.1 down to what §6.0 doesn't cover (notice boards, the inscription as a
        styled real `<h2>`, which keeps headings accessible), and point to the §6.0 table for
        colours. Delete the duplicate `Ground` line in §8.

### [Issue 20] [`design_critic`] - Severity: Major
*   **Affected Scope:** [Lines 172-174, 71-72](docs/portfolio-revamp-prd.md#L71-L72) (§4, §6.0 rule 2)
*   **Discrepancy Description:** Accessibility and anchors aren't specified:
    - Carved inscriptions could replace the real `h2`.
    - The scene isn't declared `aria-hidden`.
    - The new anchors (`#experience`, `#orgs`) and the removal of `#research` aren't spelled out.
    - It's unclear whether "jump-scrolls the soldier" means any JS.
*   **Rationale:** Screen readers and the nav depend on real headings and anchors.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. It's folded into Issue 7 and Issue 19 edits plus one line in §4.
*   ***Proposed Edit:***
    *   Location: §4
    *   Change: The nav is plain `href` anchors (`#experience`, `#work`, `#orgs`, `#contact`) with
        no JS. The soldier follows the scroll on its own. `#research` is removed.

### [Issue 21] Nits (merged) [`structural`, `implementation_readiness`, `zoom_out`, `design_critic`] - Severity: Nit
*   **Affected Scope:** various
*   **Discrepancy Description:** Smaller wording and accuracy problems:
    - Q14 and Q17 have no inline markers.
    - The §11 lead-in says every question has a default, but Q3 doesn't.
    - Numbering scope isn't stated (it's per band, as today).
    - Sources (the Google Doc, the org sites) aren't linked.
    - Long lines in §5.3 and §7.
    - §6 starts at 6.0.
    - `mdls` isn't an EXIF check.
    - The "readable on first paint (`Reveal`)" claim isn't accurate.
    - The Cinzel token and font link aren't stated.
    - The nav says "Projects" while the wall says "Projects & Research".
    - The "under 30 s" goal can't be measured.
    - There's no Problem paragraph, and §10 isn't labelled Non-goals.
    - "They're committed" isn't true yet (git status shows them untracked).
*   **Rationale:** Polish and accuracy.
*   ***AI Suggestion:*** PROPOSE FIX for the accuracy ones; DECLINE the rest
*   ***Justification:*** Fix the inaccurate claims (`Reveal`, `mdls` → "stripped by `sharp` at
    build", "committed"), the lead-in, the markers, the Problem/Non-goals labels, the numbering
    scope, the source links and the Cinzel token (`--font-display`, weights 400/600). Decline the
    wrapping, the 6.0 numbering and the "Projects" label (intentional: the short nav label).
*   ***Proposed Edit:***
    *   Location: as listed
    *   Change: As described in the justification.

---

## Summary

| Category | Count | Issues |
|---|---|---|
| PROPOSE FIX | 17 | 1, 2, 5-11, 14-21 (13 split: data gate as a fix) |
| ESCALATE | 4 | 3 (orgs in Now line), 4 (drop toggle), 12 (flat vs painterly), 13 (where it's hosted) |
| CONTEST | 0 | none |
| DECLINE | part of 21 | minor nits |

New dependency proposed: `sharp` (devDependency, Issue 2).
