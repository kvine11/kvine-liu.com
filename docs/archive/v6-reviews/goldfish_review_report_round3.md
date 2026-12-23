# Goldfish Annotated Review Report

Status: resolved (round 3). Auto accept: all 15 PROPOSE FIX items applied in PRD v4; docs/moodboard/ added to .gitignore.

**Target:** `docs/portfolio-revamp-prd.md` (full file, 534 lines at review time)

**Round:** 3 of up to 5. Earlier rounds: `goldfish_review_report_round1.md`, `_round2.md`.

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Raw findings:** 7 Blockers, 25 Majors, 24 Nits. After merging duplicates, that comes to 16 issues.

**Round result: not clean.** The structural reviewer passed the document with no Blockers. The other three
found real defects, all in the P1 test, the soldier mechanics (P3) and the scene layout (P2).

**Round-2 fixes that held:**
- the success check
- the test filename and extension
- non-goals
- the text-surface rule
- the sky layers
- the token mapping
- phasing
- per-phase `CLAUDE.md` updates
- dropping the dialog
- the risk rows
- the alt text

**Reopened:** the soldier spec from Issue 7 (round 2). The mechanism was chosen, but its geometry was
wrong. This is not churn: reverting to one soldier per wall would remove the problem, but that is the
owner's decision, so the fix stays within it.

**Not adopted as findings:** requests to pin every tuned value in the PRD, such as viewBoxes, exact
keyframes and tile sizes. zoom_out (N4) argues the PRD already carries too much implementation
detail. Resolution: the PRD fixes mechanisms and constraints and labels numbers as *starting values,
tuned in phase*.

**Verified by me:**

| Pair | Contrast |
|---|---|
| `nav` on chip (`#EAD9C1`) | 5.69 |
| `label` on stone | 4.13 (fails AA small text) |

`public/apple-touch-icon.png` exists and `.gitignore` has no `docs/moodboard/`.

---

## Prioritized Findings & AI Suggestions

### [Issue 1] [zoom_out, implementation_readiness, design_critic] - Severity: Blocker
*   **Affected Scope:** §8 last paragraph, §10 site-data list
*   **Discrepancy Description:** "`public/` holds no `.png`/`.jpg`" fails on the existing, required
    `public/apple-touch-icon.png`. Because of that, P1 can never finish.
*   **Rationale:** The check is broader than the risk it guards against.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Verified on disk.
*   ***Proposed Edit:*** Scope the check to `public/assets/orgs/**`, where only `.webp` is allowed.
    Add one more assertion: every `.webp` under that folder is referenced by some photo `src`, with no
    orphans. That assertion also covers Issue 5.

### [Issue 2] [implementation_readiness, design_critic, zoom_out] - Severity: Blocker
*   **Affected Scope:** §7.3
*   **Discrepancy Description:** The soldier geometry is undefined or broken in four ways:
    - **Snap-back.** `fill-mode` isn't stated, so a leg snaps back after its range ends.
    - **No net movement.** Every anchor equals the bottom-left rest position, so each leg's translate
      nets to zero, and the nested translates would need deltas.
    - **Ranges depend on section height.** `entry 0% cover 50%` changes with how tall a wall is, and
      two short walls' legs overlap.
    - **Starts mid-arc.** The hero is short, so the soldier loads mid-arc on a 900–1100px viewport.
    - **Shared grapple lines.** The lines are one set of paths animated by three legs, so three
      animations write `opacity` to them. Opacity multiplies, so the lines would show only if all
      three legs were active.
*   **Rationale:** As written, the soldier doesn't do what the PRD says.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** All four points are valid under the CSS scroll-timeline spec.
*   ***Proposed Edit:*** Redefine the soldier as **one persistent figure, with a closed arc per wall**:
    - **Shape of a leg.** Each leg swings out on its grapple lines and returns to the rest pose, so the
      legs never add up and `fill-mode` doesn't matter. The page scrolling underneath the fixed figure
      gives the sense of travel.
    - **Timeline.** Each leg's timeline is a `view-timeline` on that wall's `<h2>`, which is small and
      roughly the same height on every wall. The range is `cover 45% cover 70%`, so the swing happens as
      the heading crosses the middle of the viewport.
    - **No overlap.** Headings are a whole wall apart, so ranges can't overlap.
    - **At rest on load.** For viewports up to about 1300px tall, the soldier is at rest when the page
      loads (the Experience heading sits below 45%). Taller viewports may load slightly into the first
      arc, which is accepted.
    - **Grapple lines.** Each leg wrapper holds its own line paths:
      `leg-1 > [lines-1, leg-2 > [lines-2, leg-3 > [lines-3, figure]]]`. Each `lines-N` is animated
      only by leg N.
    - **Starting values, tuned in P3:** rotate −35°→+20°→0°, arc apex `translate(-24px, -40px)`.
    - **CSS order note.** Write the `animation` shorthand first, then `animation-timeline` and
      `animation-range`, because the shorthand resets them.

### [Issue 3] [zoom_out, implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §7.3 rest pose, §7.4 gate
*   **Discrepancy Description:** The soldier sits bottom-left, but between 768px and roughly 1100px
    there's no left gutter, and from `lg` up the hanging numbers fill it. The soldier would cover text
    or catch clicks. Its z-order and `pointer-events` aren't specified.
*   **Rationale:** This breaks "content never waits on motion".
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. The right gutter has no hanging numbers.
*   ***Proposed Edit:***
    - **Position.** The soldier rests in the **right gutter**, vertically centred:
      `right: max(24px, calc((100vw - 840px) / 4 - 36px))`.
    - **Layering.** `pointer-events: none`, with z above the wall bands. It never overlaps a panel.
    - **Motion gate.** The motion media condition moves from `768px` to `1100px`, where the gutter is at
      least 130px.

### [Issue 4] [zoom_out, implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §4 item 1, §7.4 static state, §9 tree
*   **Discrepancy Description:** The hero has no "parapet" for the soldier to stand on. The hero is a
    parchment panel, and walls exist only in the wall bands.
*   **Rationale:** The spec references markup that doesn't exist.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. I wrote it.
*   ***Proposed Edit:***
    - The moving soldier starts at its right-gutter rest pose.
    - The **static** soldier (`aria-hidden`) stands on top of the Experience wall band, right-aligned
      with the inscription, which is a wall that actually exists.
    - Remove "parapet" from §4 and from the tree.

### [Issue 5] [zoom_out, design_critic] - Severity: Major
*   **Affected Scope:** §3 moodboard rule, §8, §14 rows
*   **Discrepancy Description:** Two leaks:
    - **Moodboard in the repo.** `.gitignore` doesn't exclude `docs/moodboard/`. Committing the PRD
      (for example, `git add docs/` in GitHub Desktop) would commit the show's frames along with it.
      "Was never committed" describes the past; nothing prevents it.
    - **Removing a photo leaves it public.** Taking a photo out leaves its two committed `.webp` files
      reachable at a predictable URL, and they stay in git history.
*   **Rationale:** The §3 guardrail and the privacy mitigation both rely on luck.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Verified against `.gitignore`.
*   ***Proposed Edit:***
    - Add `docs/moodboard/` to `.gitignore` in P1, and list it in §9.
    - Removal steps become: edit `site.js`, delete both `.webp` files, delete the original. The orphan
      test from Issue 1 catches a forgotten delete.
    - The risk row notes that complete removal from a *public* repo needs a history rewrite. The repo is
      private today.

### [Issue 6] [zoom_out] - Severity: Major
*   **Affected Scope:** §7.1, §7.2
*   **Discrepancy Description:** Wall bands are full-width, opaque and sit in the page flow. If they
    touch each other, the fixed sky, mountains and town only show around the hero and contact, and
    most of the P2 painting budget is hidden.
*   **Rationale:** This decides how much of P2 is worth building.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. The swing reads best across open sky anyway.
*   ***Proposed Edit:*** Wall bands are separated by **40vh gaps** where the scene shows through. These
    gaps are the open sky the soldier swings across. They're also above the hero and below the last
    wall.

### [Issue 7] [zoom_out, implementation_readiness] - Severity: Major
*   **Affected Scope:** §7.1 wall bands
*   **Discrepancy Description:** A single `wall-face.svg` repeated horizontally can't keep the
    parapet at the top and the grass at the bottom on walls whose height depends on their content.
*   **Rationale:** It's the main P2 asset.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Three CSS background layers per band:
    - `wall-parapet.svg` (`repeat-x`, top)
    - `wall-face.svg` (repeats both ways, tile about 320×240)
    - `wall-grass.svg` (`repeat-x`, bottom)

    The P1 flat version is `bg-stone`. List the three files by name in §7.1 and §9.

### [Issue 8] [implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §7.3 parallax
*   **Discrepancy Description:** "0.15× the scroll" can't be expressed: `scroll()` keyframes map
    progress, not pixels. The plane sizes aren't given, so translated planes would show gaps.
*   **Rationale:** You can't write that CSS.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - Parallax uses fixed travel over the whole scroll. Starting values: `mountains` translates
      0 → −15vh and `town` translates 0 → −35vh.
    - Each plane is sized 100vw × (100vh + its travel), anchored to the bottom.
    - Move the parallax text into §7.1.

### [Issue 9] [design_critic] - Severity: Major
*   **Affected Scope:** §7.1 performance paragraph, §7.4 static state
*   **Discrepancy Description:** "Filters rasterize once" overstates it. Filter-heavy SVGs
    re-rasterize on resize, zoom or a DPR change, and Safari is slow with SVG filters. The static state
    still downloads `sky-dusk`, which it never shows.
*   **Rationale:** This is a performance claim with nothing checking it.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid. The claim is mine and was too strong.
*   ***Proposed Edit:***
    - Reword: "rasterized when display size or DPR changes, never on scroll."
    - Budget: each SVG ≤ 60 KB, checked with a throttled-CPU mobile Lighthouse run **during P2**, not
      only before deploy.
    - `sky-dusk` is a CSS background declared only inside the motion gate, so the static state never
      downloads it.
    - Move `sky-dusk` to P3, which also shrinks P2.

### [Issue 10] [design_critic, zoom_out] - Severity: Major
*   **Affected Scope:** §6 text surfaces, §7.2
*   **Discrepancy Description:** Three text-surface gaps:
    - **Inscriptions.** Their 7.1:1 contrast is measured on flat stone. From P2 they sit on a textured
      wall face.
    - **Hanging numbers.** These can land on stone: `label` on stone measures **4.13:1**, below AA for
      small text.
    - **Chip text.** `nav` on the chip isn't listed (5.69).
*   **Rationale:** These are text-on-stone cases outside the "parchment only" rule.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** I computed 4.13 and 5.69 myself.
*   ***Proposed Edit:***
    - Each inscription sits on a flat, untextured stone plaque, and its contrast is re-measured at the
      P2 checkpoint.
    - The notice board's left padding covers the hanging numbers: the board extends 92px past the
      column at `lg`. Numbers therefore always sit on parchment.
    - Add the chip row (5.7:1) to the contrast table.

### [Issue 11] [implementation_readiness, zoom_out, design_critic] - Severity: Major
*   **Affected Scope:** §7.2, §9
*   **Discrepancy Description:** Layout details are missing:
    - **Stacking in P1.** `Ground` is removed in P1, but `Scene` only arrives in P2, so P1 has no
      stacking context.
    - **NavBar.** It's missing from the list of components that take the 840px cap.
    - **"Parchment panel".** Never defined.
    - **Wall and inscription styling.** Size, weight and case are missing.
    - **Band names.** The literal names are missing.
*   **Rationale:** P1 can't be built as written.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - **App markup in P1:** `<div class="relative isolate">` wraps the content in `relative z-10`.
      From P2, `<Scene/>` is its first child.
    - **Parchment panel:** the class string is `rounded-md bg-bg` plus the existing padding.
    - **840px cap:** NavBar, Hero, each notice board and Contact each get `mx-auto max-w-[840px]`.
    - **Inscription:** Cinzel 600, `clamp(28px,6vw,40px)`, `tracking-[0.04em]`, centred on its plaque,
      above the board. `FadingRule` stays between entries.
    - **Bands:** `{id:"experience",name:"Experience"}`, `{id:"work",name:"Projects & Research"}`,
      `{id:"orgs",name:"Organizations",now:false}`.
    - **Cinzel:** load weight 600 only.

### [Issue 12] [implementation_readiness, design_critic] - Severity: Major
*   **Affected Scope:** §5.1, §6 links, §7.2 moments, §10
*   **Discrepancy Description:** Several component and test gaps:
    - **Moments.** Props, where it sits in the entry, the grid and `sizes` are unspecified.
    - **Key-to-URL mapping.** Untested.
    - **Underline.** The class and which elements get it are unspecified, and "never size" contradicts
      the 1px→2px hover.
    - **Chips.** Their classes change, which contradicts "no class name changes".
    - **Photo links.** No `rel`.
*   **Rationale:** The builder would have to make these choices.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - **Moments placement and props:** `<Moments moments={…}/>` renders after the tags and before the
      link rows.
    - **Moment markup:** each moment is an `<h4>` (15px `text-ink`), an optional caption (`text-nav`),
      and photos in a `grid gap-4 md:grid-cols-2` grid.
    - **Photo `<img>`:** `src` is the 800w file, `width`/`height` attributes set, `sizes` is
      `(min-width: 768px) 300px, 100vw`.
    - **Photo `<a>`:** `rel="noreferrer"`, plus a visually hidden "(opens full size)".
    - **Underline:** `underline decoration-accent decoration-1 underline-offset-4 hover:decoration-2`
      on nav anchors, linked titles, link-row labels and contact links. Contact drops `border-b`.
      Photo links get no underline.
    - **Hover:** reword to "only colour, decoration thickness and transform change; never layout".
    - **Chips:** `border-divider bg-stone/50`, where `divider` is
      `color-mix(in srgb, #6E5540 30%, transparent)`.
    - **"No class name changes":** reword to "token names keep their meaning; chip and link classes
      change as listed".
    - **Test:** a `ProjectEntry` case asserts `srcset` and `href` for `dsp/banquet` and for a `-2` key.

### [Issue 13] [design_critic, implementation_readiness, zoom_out] - Severity: Major
*   **Affected Scope:** §11 P3, §7.4 support check
*   **Discrepancy Description:** Gaps in P3 planning:
    - **No structure.** P3 has no budget, checkpoint or minimum set, though it's the riskiest phase.
    - **Safari dependency.** "Done when" needs Safari, but Safari's support isn't verified.
*   **Rationale:** A scope risk within the continuous-soldier decision.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - **Budget:** 2 sessions.
    - **Minimum set:** the static soldier, parallax and the dusk cross-fade. The swing is additive.
    - **Checkpoint:** Kevin reviews for IP and quality.
    - **If the swing fails** the budget or the checkpoint: the static soldier ships everywhere, and the
      swing becomes a follow-up.
    - **If Safari lacks `timeline-scope`:** the swing ships Chromium-only, and Safari gets the static
      state through the `@supports` gate.

### [Issue 14] [structural, implementation_readiness] - Severity: Major
*   **Affected Scope:** §11 `CLAUDE.md` column, §9 file table
*   **Discrepancy Description:** Three gaps in the `CLAUDE.md` plan and the file table:
    - **Sections not covered:**
      - Commands, which gains `npm run photos`.
      - Next Steps, which still says "both bands are full" and mentions the research band.
    - **Wrong section name.** "Overview" should be "Project Overview".
    - **Timing.** The Ground and BBQ Logo sections are deleted in P2, but their files go in P1.
    - **Missing from §9.** `package-lock.json` and the test files.
*   **Rationale:** Missing rows mean sections go stale.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:***
    - **P1 `CLAUDE.md` updates:** Project Overview, Project Structure, Commands, Design System, Theme
      (delete), The Ground (delete), The BBQ Logo (delete), Layout Notes, Next Steps, Testing.
    - **P2:** a new Scene section.
    - **P3:** Scroll Reveal plus a new Motion section.
    - **§9 additions:** `package-lock.json` (P1, `sharp` pinned by the lockfile), a "test files: see
      §10" row, the scene files listed by name, and `.gitignore` marked "commit in P1".

### [Issue 15] [structural] - Severity: Major
*   **Affected Scope:** §6 item 6
*   **Discrepancy Description:** Spec subsections (tokens, text surfaces, links) are nested inside a
    single list item. Every other section uses H3s.
*   **Rationale:** It breaks the document's own heading hierarchy and is fragile to render.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Valid.
*   ***Proposed Edit:*** Promote to H3s: 6.1 Principles, 6.2 Palette and tokens, 6.3 Text surfaces and
    contrast, 6.4 Links, 6.5 Type.

### [Issue 16] Nits (merged) - Severity: Nit
*   ***AI Suggestion:*** PROPOSE FIX, except the cosmetic items marked DECLINE.
*   **`ProjectEntry` test count:** "three cases" should be four. Write them as a sub-list.
*   **Q10:** Add Q10 to Resolved (mobile soldier is static). Group the un-numbered decisions under
    "Other decisions (§2)".
*   **§13 Alternatives:** Cite §2 instead of "Kevin chose".
*   **§10:** Drop the repeated "checked by hand".
*   **`site-data.test.jsx`:**
    - Add `// @vitest-environment node`, since `sharp` under jsdom risks realm errors.
    - Aspect-ratio tolerance is ±1px after rounding.
    - The text scan covers text files only.
*   **`photos.mjs`:**
    - Exit non-zero if an original is narrower than 1600px.
    - Print each original's width and height for pasting into `site.js`.
*   **Static soldier:** it is `aria-hidden`.
*   **DECLINE:**
    - moving Non-goals next to §1 (the cross-reference works)
    - the remaining implementation-detail trims (resolved by labelling numbers as starting values)

---

## Summary

| Category | Count | Issues |
|---|---|---|
| PROPOSE FIX | 15 | 1–15, plus the nits in 16 |
| ESCALATE | 0 | none |
| CONTEST | 0 | none |
| DECLINE | part of 16 | cosmetic items |

Settled findings carried forward: none.
