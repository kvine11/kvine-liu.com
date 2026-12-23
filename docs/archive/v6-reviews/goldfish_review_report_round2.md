# Goldfish Annotated Review Report

Status: resolved (round 2). Issue 7 decided: one continuous soldier (nested legs on named view timelines). All PROPOSE FIX items applied in PRD v3.

**Target:** `docs/portfolio-revamp-prd.md` (full file, 413 lines at review time)
**Round:** 2 of up to 5. Round 1 is archived in `goldfish_review_report_round1.md`.
**Reviewers:** design_critic, structural, zoom_out and implementation_readiness all completed.

The reviewers raised 8 Blockers, 28 Majors and 34 Nits in total. After merging duplicates,
15 issues remain. **The round is not clean**, so convergence needs two clean rounds in a
row after this one.

Round-1 fixes that held: no reviewer raised the data-shape crash, the photo naming, the
missing alternatives or risks sections, the file table, the phases or the rig claim
again. Round-1 fixes that were reopened:
- The contrast claim ("all text on parchment") was too broad. See Issue 4.
- The motion spec was incomplete. See Issues 5 and 7.

Verified by me:
- jsdom 30.0.1 has no `HTMLDialogElement.showModal`/`close` (probed: both `undefined`).
- `vite.config.js` collects only `test/**/*.test.jsx`.
- The moodboard and originals were never committed (`git log --all` has no history for
  those paths).
- Contrast, computed with the WCAG formula:

  | Pair | Ratio |
  |---|---|
  | charcoal / parchment | 10.22 |
  | charcoal / stone | 7.10 |
  | forest / parchment | 9.89 |
  | leather / parchment | 5.94 |
  | forest / charcoal | 1.03 |

---

## Prioritized Findings & AI Suggestions

### [Issue 1] [all four] - Severity: Blocker
*   **Affected Scope:** §1 success criteria, §7.4, §12 Canvas row, §13 "theme slows the scan" row
*   **Discrepancy Description:** The success check "visible with JS disabled" can never pass.
    `index.html` ships an empty `#root`, and the page is rendered on the client.
    The same false premise appears in "in the DOM on first paint" and in rejecting Canvas as
    "hidden from no-JS rendering".
*   **Rationale:** A check that fails by design can't be used to accept the work.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. I wrote it wrong. Zoom-out advises against adding a
    prerender step just to rescue the wording, and I agree: it would be new scope nobody
    asked for.
*   ***Proposed Edit:*** Restate the check as:
    > every entry's text is in the DOM on the first client render and never waits on scene
    > or soldier motion. Checked in Chrome, Safari and Firefox, with reduced motion on and off.

    Also:
    - Exempt `Reveal`'s 700ms fade by name.
    - Drop the Canvas "no-JS" reason. Keep its JS-weight reason.
    - Update the §13 check to match.
    - Add "no prerendering or SSR" to Non-goals.

### [Issue 2] [design_critic, structural, implementation_readiness] - Severity: Blocker
*   **Affected Scope:** §8 (photos), §10 `site-data` row, §13 "moodboard deployed" row
*   **Discrepancy Description:** Two problems with the planned `site-data` test:
    - `test/site-data.test.js` never runs, because Vitest's include pattern is `*.test.jsx`.
    - Even if it ran, banning `docs/` and `photos/` prefixes in a `src` key checks nothing.
      The component always adds `/assets/orgs/` to the front, and the real leak paths are an
      `import` or `url()` in a component or in CSS.
*   **Rationale:** The only automated IP and deploy guard is dead code.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Verified against `vite.config.js:13`.
*   ***Proposed Edit:*** Rename the file to `test/site-data.test.jsx`, which matches the
    existing include pattern and convention, so `vite.config.js` stays untouched. The test
    asserts:
    - every photo has a non-empty `alt`
    - `width`/`height` match the aspect ratio of the generated `.webp` (read with `sharp`)
    - both widths exist
    - the generated `.webp` carries no EXIF
    - no file under `src/`, `index.html` or `public/` contains the strings `docs/moodboard`
      or `photos/`
    - `public/` contains no `.png`/`.jpg` originals

### [Issue 3] [structural] - Severity: Blocker
*   **Affected Scope:** §1 "Non-goals are in §12"
*   **Discrepancy Description:** The cross-reference is broken. §12 is Alternatives, and no
    Non-goals section exists. The v2 rewrite dropped the old "Out of scope" section.
*   **Rationale:** The standard requires Goals & Non-goals.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. I lost it in the rewrite.
*   ***Proposed Edit:*** Restore the section as §12 Non-goals:
    - no per-entry case-study pages
    - no CMS
    - no sound
    - no prerendering or SSR
    - no Firefox swing polyfill
    - no swing on mobile
    - no multi-photo carousel or lightbox yet
    - no analytics

    Renumber the sections after it.

### [Issue 4] [all four] - Severity: Major (round-1 fix reopened)
*   **Affected Scope:** §6 item 6 (palette and contrast), §7.2 (layout)
*   **Discrepancy Description:** "All text sits on parchment" is false in three places:
    - Wall inscriptions sit on stone.
    - Hero, nav and contact text sits over the sky, which runs from blue to amber.
    - That means a dusk contrast case does exist.
*   **Rationale:** The accessibility promise the theme rests on is overstated.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Name a surface for every piece of text:
    - Nav, hero and contact each sit on their own parchment panel, the same notice-board
      surface as the entries.
    - Inscriptions are charcoal on stone, which measures **7.10:1**.

    Contrast table:

    | Text | Surface | Ratio |
    |---|---|---|
    | charcoal | parchment | 10.22 |
    | leather | parchment | 5.94 |
    | forest | parchment | 9.89 |
    | charcoal | stone | 7.10 |

    State the rule: **no text is ever set directly on the sky or the scene.** Fix the "11:1"
    figure to 10.2.

### [Issue 5] [all four] - Severity: Major (round-1 fix reopened)
*   **Affected Scope:** §6 item 1, §7.1, §9 tree, §11 P2
*   **Discrepancy Description:** Two parts of the scene can't work as written:
    - **The sky.** It must shift from blue to amber, but it's a single static `<img>` that only
      moves by `transform`, and a transform can't change colour. The resting colour isn't
      given. P2 lists a "sky gradient" while also saying "no motion yet".
    - **The wall.** It appears twice: as a fixed `wall.svg` plane and as an in-flow band in
      each section. How the two relate is undefined.
*   **Rationale:** This would lead to two parallel implementations.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** One paragraph that settles the layers:
    - **Fixed scene** (`aria-hidden`): `sky-day.svg`, plus `sky-dusk.svg` stacked on top with
      its opacity driven 0 → 1 by a `scroll()` timeline (opacity is composited cheaply), then
      `mountains.svg` and `town.svg`, which move by parallax `transform`.
    - **Static state:** the day sky only.
    - **Walls are in-flow only.** Each wall band's `<section>` has `wall-face.svg` as its
      background, with a grass foot along its bottom edge. The fixed `wall.svg` and
      `foreground.svg` planes are dropped.
    - **Layer files**, built in this order: `sky-day`, `wall-face`, `mountains`, `town`,
      `sky-dusk`.
    - **Minimum shippable set:** `sky-day` + `wall-face`. The rest are added one file at a
      time.

### [Issue 6] [zoom_out] - Severity: Major
*   **Affected Scope:** §7.1 checkpoint, §11 P2
*   **Discrepancy Description:** Hand-painting the SVGs is the least bounded task in the
    PRD:
    - The P2 checkpoint has a pass condition but no exit if it fails.
    - The "raster plates" fallback needs art we don't have.
*   **Rationale:** Scope risk within the chosen look. It doesn't challenge the look itself.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - P2 gets a time budget of 2 working sessions, built in the Issue-5 order.
    - At the checkpoint Kevin either accepts, or asks for one more texture pass.
    - After that pass, whatever layers pass ship, and the rest wait on their own follow-up.
    - Drop "raster plates" from the mitigation. It stays only as a future option.

### [Issue 7] [all four] - Severity: Major (decision)
*   **Affected Scope:** §4, §7.3, §9 tree, §7.4 mobile
*   **Discrepancy Description:** As specified, a single `position: fixed` soldier can't be driven:
    - Its own `view()` timeline never advances, because the element never moves.
    - Three per-wall animations writing `transform` override one another. Making it work
      needs `timeline-scope`, named timelines, and `animation-range` or
      `animation-composition`.
    - Mobile also needs a second "static per wall" soldier.
*   **Rationale:** This is the most fragile design available.
*   ***AI Suggestion:*** ESCALATE
*   ***Justification:*** There's a real trade-off, and only you can weigh it.
    *Recommendation:* **one soldier per wall** (zoom-out's proposal):
    - A `<Soldier>` sits inside each wall band, animated by that band's own `view()`
      timeline. It swings in from the previous wall and lands on this one.
    - That means one component, no `timeline-scope` and no transform conflicts.
    - Mobile and reduced motion become the same element with its animation gated off.
    - The hero has one standing soldier.

    The cost: it reads as the soldier arriving at each wall, not as one figure travelling
    continuously. At 48–72px across long scroll gaps, that difference is hard to see. The
    alternative is one fixed soldier on a single `scroll()` timeline with `animation-range`
    per wall. That's harder, and support needs checking.
*   ***Proposed Edit:*** Pending your answer.

### [Issue 8] [design_critic, zoom_out] - Severity: Major
*   **Affected Scope:** §6 item 6, `ProjectEntry` / NavBar / Contact link styling
*   **Discrepancy Description:** Forest on charcoal is 1.03:1, so links in body copy can't
    be told apart by colour. Today's hover is a colour change from ink to accent, which
    becomes invisible. Contact links have no ↗ glyph.
*   **Rationale:** Colour alone no longer marks what's clickable.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. Computed 1.03:1.
*   ***Proposed Edit:*** Links are underlined in forest at all times
    (`underline-offset-4`, 1px). On hover the underline thickens to 2px and the ↗ nudges, as
    it does today. Nothing resizes. Every external link keeps its ↗.

### [Issue 9] [implementation_readiness] - Severity: Major
*   **Affected Scope:** §6 item 6, §9 `index.css` row
*   **Discrepancy Description:** The new palette names don't map to the existing tokens. 34
    uses across 10 files refer to `ink`, `nav`, `label`, `accent`, `bg` and `divider`. It's
    unclear whether class names change, what `nav`, `bg`, `divider`, the focus ring and the
    chips become, and what the new `color-scheme` is.
*   **Rationale:** Without a mapping the implementer has to decide.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. Keeping the token names means no component class edits.
*   ***Proposed Edit:*** Keep every token name and re-point its value. No component class
    names change.

    | Token | New value | Contrast on parchment |
    |---|---|---|
    | `ink` | charcoal `#3E3535` | 10.2 |
    | `nav` | `#5C4F4A` | 6.75 |
    | `label` | leather `#6E5540` | 5.94 |
    | `accent` | forest `#283F23` | — |
    | `bg` | parchment `#FFEBD0` | — |
    | `divider` | leather at 30% | — |

    Add `stone` `#D5C6B1`. Chips use `bg-stone/50` and `border-label/30`. The focus ring
    stays `ink`. Set `color-scheme: light`.

### [Issue 10] [all four] - Severity: Major
*   **Affected Scope:** §11 phases, §9 file table
*   **Discrepancy Description:** The phases have gaps:
    - It's undefined what P1 looks like. The palette arrives in P2, yet P1 removes the switch.
    - Leftover theme script and overrides would strand light-OS users in cream mode.
    - P1 claims to be "exactly the reduced-motion and mobile version", which isn't true.
    - There's no file list per phase.
*   **Rationale:** The standard requires each phase to be buildable and to name the files it
    touches.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - Move the token re-point (Issue 9), the Cinzel font link, and the removal of the theme
      script and `[data-theme]` overrides **into P1**. `Ground` is deleted in P1, and P1 has a
      plain parchment page with stone wall bands drawn in CSS.
    - Give each phase its own file list.
    - P1 becomes "the content-complete baseline".

### [Issue 11] [zoom_out, design_critic] - Severity: Major
*   **Affected Scope:** §2, §11 P4
*   **Discrepancy Description:** `CLAUDE.md` stays wrong through P1–P3. It still mandates
    text-only, no marks, one ink-blue accent, the toggle and the Ground. Every
    implementation session reads it as binding.
*   **Rationale:** Docs that contradict the code invite reverts.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Each phase updates the `CLAUDE.md` sections it touches:
    - **P1:** Overview, Project Structure, Theme (delete), Design System tokens, Testing.
    - **P2:** The Ground (delete, replaced by Scene), The BBQ Logo (delete).
    - **P3:** Scroll Reveal and motion.

    P4 is dropped.

### [Issue 12] [all four] - Severity: Major (decision)
*   **Affected Scope:** §8 presentation, §9 `PhotoDialog`, §10 `PhotoDialog` test
*   **Discrepancy Description:** jsdom 30.0.1 has no `showModal()`, so the dialog test would
    only exercise a stub. Every moment also has just one photo. And the thumbnail spec is
    incomplete: no `sizes`, no `loading`, no `<button>` or `<a>` trigger, and no
    accessible name.
*   **Rationale:** The component and its test aren't needed yet. The test would prove
    nothing.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Verified that jsdom lacks `showModal`. The PRD never asked for an
    in-page lightbox; I added it.
*   ***Proposed Edit:*** Drop `PhotoDialog` and its test.
    - Each thumbnail becomes `<a href="/assets/orgs/dsp/banquet-1600.webp">` wrapping an
      `<img srcset=… sizes="(min-width: 768px) 360px, 100vw" loading="lazy" decoding="async">`.
    - The link opens the full image in a new tab, and its accessible name is the `alt`.
    - Moment titles are `<h4>`.
    - An in-page viewer comes back when a moment gets two photos.

### [Issue 13] [structural] - Severity: Major
*   **Affected Scope:** §13 risks
*   **Discrepancy Description:** The risk table is missing rows:
    - no privacy row for third-party photos
    - metadata stripping has no risk row and no test
    - nothing limits committed `.webp` files growing the git history
*   **Rationale:** The standard requires security and scale limits.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Add three rows:
    - **Third-party photos.** Consent confirmed 2026-12-21. If anyone withdraws, removing
      their photo is a single `site.js` edit plus a file delete.
    - **Location or camera metadata in the output.** `sharp` strips it, and `site-data` checks
      it.
    - **`.webp` history growth.** About 150–300 KB per photo across both widths, which is
      acceptable up to around 100 photos. Revisit if that's exceeded.

### [Issue 14] [structural, implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §5.4 DSP alt table
*   **Discrepancy Description:** The Ami Social alt text is a process note, not alt text.
*   **Rationale:** The data test requires a literal, non-empty `alt`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** I viewed the photo.
*   ***Proposed Edit:*** Ami Social alt: "Delta Sigma Pi members making the fraternity hand
    sign under string lights at night". Kevin approves all three.

### [Issue 15] Nits (merged) - Severity: Nit
*   ***AI Suggestion:*** PROPOSE FIX for the accuracy and testability items. DECLINE the
    pure formatting ones.
*   **Fix:**
    - **Tests:**
      - Add an "entry with no description renders no description paragraph" test.
      - Drop the `matchMedia` mock: nothing uses it once `Ground` is gone.
      - Add `npm run build` to CI (`.github/workflows/test.yml`), so "build passes" is
        enforced rather than manual.
    - **Data shape and file table:**
      - "One new optional field" becomes "two" (`now`, `moments`).
      - Add a `Wall` row: it lives inside `Walls.jsx`.
      - Mark the `.gitignore` row done.
      - Add a `TESTING.md` row, since its references to ThemeToggle and Projects change.
    - **Wording:**
      - Note that the Now line's order changes to BruinPlan · ARIA · Job Agent, as expected.
      - Reword "the build needs no sharp" to "the build never runs sharp; it's still
        installed as a devDependency".
      - Mark the bundle KB figures as approximate.
    - **`photos.mjs`:** `withoutEnlargement`, webp quality 80, accept jpg/jpeg/png. It's a
      no-op when `photos/` is missing (a fresh clone), never deletes outputs, and drops the
      "skip if newer" logic.
    - **Originals backup:** state that the originals have to be backed up outside the repo.
    - **§7.4 gate:** add the condition `(min-width: 768px)`.
    - **§14:** clean up the open questions list (Q3 moves to resolved).
    - **The `js` block:** mark it as illustrative.
    - **Alternatives:** add the data-shape choice (orgs as entries vs a separate `orgs`
      export) to §12.
*   **Declined:** blank lines between metadata lines, "none" vs "none (no chip row)", the
    path column mixing styles, the language tag on the tree fence.

---

## Summary

| Category | Count | Issues |
|---|---|---|
| PROPOSE FIX | 13 | 1–6, 8–11, 12 (lightbox → link), 13, 14, plus the 15 nits |
| ESCALATE | 1 | 7 (one soldier per wall vs one continuous traveller) |
| CONTEST | 0 | none |
| DECLINE | part of 15 | pure formatting |

Settled findings carried forward from round 1: none, because every round-1 item was fixed rather than contested.
