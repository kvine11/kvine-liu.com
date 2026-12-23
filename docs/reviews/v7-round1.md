# Goldfish Annotated Review Report: PRD v7, round 1

Status: resolved (v7 round 1). E1–E4 answered by Kevin (all recommended options); all fixes applied in PRD v8.

**Target:** `docs/portfolio-revamp-prd.md` (v7, interactive 3D, full file, 313 lines)

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Raw counts:**

| Severity | Count |
|---|---|
| Blockers | 7 (design 1, structural 1, readiness 5) |
| Majors | 32 |
| Nits | 28 |

After merging duplicates, 18 issues remain. **The round is not clean.**

---

## Escalations (owner decisions)

### E1. What a bare URL shows first
*   **Raised by:** design, readiness
*   **Scope:** §2, §5.5, §7 "Loading"
*   **Problem:** The PRD contradicts itself. §2 says the world is the default for capable devices, but `?world` and "list renders first" suggest the list is the default.
*   **Recommendation:** Capable devices open the **world**. A loading screen covers the list while the world loads, and "Skip to list" stays visible the whole time. The list is the default only for no WebGL, reduced motion, or a world that fails to load.

### E2. The card's interaction model
*   **Raised by:** all four reviewers
*   **Scope:** §5.1, §5.3, §5.4, §8
*   **Problem:** The card "takes focus as a dialog" but also "closes when you move away". Under pointer lock there's no cursor, so links on the card can't be clicked, and the browser takes Esc to exit pointer lock first.
*   **Recommendation:** The card is **modal**:
    - Opening it releases pointer lock and pauses the world.
    - Focus moves into the card.
    - Esc or ✕ closes it, and a click resumes mouse look.
    - Drop "moving away closes it".

### E3. The order of entries in each ring
*   **Raised by:** structural, design, readiness
*   **Scope:** §2, §6
*   **Problem:** Entry order sets where each landmark sits around its ring. The sketch order and `site.js` disagree:

    | Ring | Sketch / §2 | `site.js` |
    |---|---|---|
    | Projects | BruinPlan, Job Agent, ARIA | BruinPlan, ARIA, Job Agent |
    | Organizations | UBS, DSP, GRC, DevX | GRC, UBS, DSP, DevX |

*   **Recommendation:** Use the sketch order.

### E4. Whether the nav bar survives in the list view
*   **Raised by:** zoom_out, readiness, design
*   **Scope:** §5.5, `navLinks`
*   **Recommendation:** Keep it (Experience · Projects · Organizations · Contact). The band id `work` becomes `projects` and `navLinks` changes with it.

---

## PROPOSE FIX

### 1. Blocker: no Alternatives section
*   **Raised by:** structural, design
*   **Proposed edit:** Add a section with one rejected option per technical choice:
    - plain three.js (rejected in favour of R3F)
    - Rapier or cannon-es (rejected in favour of hand-written physics)
    - zustand (rejected in favour of refs plus React state)
    - a router (rejected in favour of hash handling)
    - drei `<Text>` (rejected in favour of `<Html>` markers)

### 2. Blocker: no file list per phase
*   **Raised by:** readiness, structural, zoom_out
*   **Proposed edit:** Add a per-phase table of path → create, modify, delete or keep:
    - Shared content components stay in `src/components/`, not a new `list/` folder.
    - **Keep:** `Hero`, `Contact`, `NavBar`, `ProjectEntry`, `Moments`, `Reveal`, `FadingRule`, `Eyebrow`, `PlaceholderEntry`.
    - **Rework as the list view:** `Walls`.
    - **Keep the grain:** `Ground`.
    - **Modify:** `package.json`, `CLAUDE.md`, `TESTING.md` and stale code comments.

### 3. Blocker: dependencies not pinned
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - `three@^0.17x`, `@react-three/fiber@^9` (React 19) and `@react-three/drei@^10`, all in `dependencies`.
    - No store library: per-frame state lives in refs inside `useFrame`, and the UI (open card, current view) uses React state.

### 4. Blocker: the switch between list and world is undefined
*   **Raised by:** readiness, design, zoom_out
*   **Proposed edit:** Add a view state table covering:
    - each URL case (no hash, `#slug`, `?world`, `?world#slug`, an unknown slug)
    - no WebGL, reduced motion, and a world that fails to load
    - the address bar after each switch (`replaceState`)
    - WebGL detection: `getContext('webgl2')`
    - how the list behaves in world mode: `inert` plus `aria-hidden`, kept in the DOM but hidden from screen readers. In world mode "Skip to list" is the accessible way in.
    - slug ids rendered in the list only

### 5. Blocker: no identifiers or defaults for landmarks
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - An enum of identifiers: `watchtower`, `seated-titan`, `workshop`, `library`, `post-office`, `observatory`, `guild-hall`, `frat-house`, `market-hall`, `clock-tower`.
    - One default per ring: Experience `watchtower`, Projects `library`, Organizations `guild-hall`.
    - An unknown value falls back to the ring default, and a data test catches the typo.
    - Open slots (`{}`) get no landmark and take up no slot in the ring.

### 6. Blocker: desktop controls conflict
*   **Raised by:** design, readiness, zoom_out
*   **Proposed edit:**
    - Q and R (or the left and right mouse buttons) fire the left and right lines. A line stays attached while its key or button is held.
    - Space jumps only.
    - **E** alone interacts with the marker under the crosshair or within range. Clicking a marker does nothing.
    - The right-click menu is suppressed.
    - With two lines attached, the character is pulled toward the midpoint of the two anchors.
    - Reel-in is dropped from P1.

### 7. Major: guided move-to and the anchor graph are needed in P1
*   **Raised by:** zoom_out, design, readiness
*   **Proposed edit:**
    - One primitive, `travelTo(target)`. It runs breadth-first search over the anchor graph (edges link anchors within range and in line of sight) and plays a scripted arc for each hop. If there's no path, it jumps there with a fade.
    - Built in P1 and used by E, deep links, touch, "Next" and the fallback.

### 8. Major: P1 is overloaded
*   **Raised by:** zoom_out, design
*   **Proposed edit:** P1 is built in this order, and each step can be reviewed on its own:
    1. list view and view switch
    2. layout, greybox, `travelTo` and cards
    3. free swinging

    Gas boost and stuck detection are cut first. P1's budget becomes 4 sessions.

### 9. Major: wall geometry and reachability
*   **Raised by:** design, readiness, zoom_out
*   **Proposed edit:**
    - **Starting values:** wall height 40 m and thickness 6 m.
    - **Markers:** float above the wall top.
    - **Placement:** each landmark sits at the radial midpoint of its band. The centre ring uses 0.5 × its radius.
    - **Swing anchors:** the start field gets a few anchors (posts and trees).
    - **Titans:** titans that carry anchors stand still; decorative titans wander.
    - **Test:** a graph-connectivity test checks that the start, every pad and the centre are all connected.

### 10. Major: physics contract
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **Simulation:**
      - a fixed 120 Hz step that carries leftover time over between frames, with the frame delta clamped to 0.1 s
      - wall crossing detected by a sign change in r − R between steps
      - a line-of-sight check when a line is fired
      - landmark boxes are colliders
      - Y is up and units are metres
    - **Starting values:**
      - gravity 25
      - run speed 8, jump 9
      - a reset after falling below y = −20, to the last pad or the start
    - **Landing:** the character is grounded on a pad and moving below 2 m/s.
    - **Signatures:**
      - `layoutWorld(bands, seed)`
      - `step(state, intents, dt, world)`
      - `buildAnchorGraph()` and `findPath()`

### 11. Major: slugs and deep links
*   **Raised by:** all four reviewers
*   **Proposed edit:**
    - `src/lib/slug.js`: lowercase, `&` becomes `and`, any other non-alphanumeric run becomes `-`.
    - An optional `slug` override in `site.js`.
    - A data test that slugs are unique and never collide with band ids or `contact`.
    - An unknown slug opens the list at the top.
    - The `id` goes on the entry wrapper in the list only.

### 12. Major: `§6` doesn't match the current data
*   **Raised by:** structural, design, readiness
*   **Proposed edit:** Rewrite §6 as a diff against the current `site.js`:
    - band `work` "Projects & Research" becomes `projects` "Projects"
    - the orders from E3
    - `navLinks` updated
    - GRC is already present, so it isn't "added"

### 13. Major: failure modes and security in Risks
*   **Raised by:** structural, design
*   **Proposed edit:** Add risk rows for:
    - **Load and runtime failures:** the world chunk fails to load, WebGL context loss, a shader error. Each one has an error boundary and falls back to the list with a notice.
    - **Pointer lock denied:** fall back to drag to look.
    - **Motion sickness:** a FOV cap and no camera roll.
    - **Deep-link input:** only matched against known slugs, never put into HTML.
    - **External links:** open with `rel=noreferrer`.
    - **Scale limit:** at most 8 landmarks per ring before the ring spacing breaks.

### 14. Major: performance claims are asserted, not measured
*   **Raised by:** design
*   **Proposed edit:**
    - Measure the gzipped world chunk at the end of P1 and record it.
    - Merge each landmark's geometry per material.
    - Outlines use inverted-hull meshes on landmarks and the character only, counted in the draw-call budget.
    - Markers are `<Html>`, so no font is fetched at runtime.
    - Name the reference devices: an M1 MacBook Air and a Pixel 7a or iPhone 12.
    - The phone fallback is a static device check plus an fps monitor during the first 5 s.

### 15. Major: the test plan has gaps
*   **Raised by:** readiness, design, structural
*   **Proposed edit:** Add tests for:
    - slugs, landmark defaults and unknown values
    - the view state table, with WebGL mocked through `HTMLCanvasElement.prototype.getContext`
    - deep links, by checking the target id and a mocked `scrollIntoView`
    - `controls.js` mapping
    - graph connectivity
    - physics determinism and no tunnelling at large steps

    Also:
    - Mark `App.test`'s nav test and `Walls.test` as modified.
    - Add a bundle-size check to CI.
    - Make the IP-string scan (`Paradis`, `Survey Corps`, `Wall Maria/Rose/Sina`) part of `site-data`.

### 16. Major: phase gaps
*   **Raised by:** readiness, zoom_out
*   **Proposed edit:**
    - The P1 loading screen is a simple parchment "Loading the walls…".
    - Phones see the world in P1 with `travelTo` by tap, so they don't wait for P3.
    - The starting notice board (Q3) is a pad plus a card showing the hero, the Now line and contact. It's built in P1.
    - Updating CLAUDE.md and TESTING.md is a P1 task.

### 17. Nits (merged)
*   Redraw the ring diagram correctly and mark it illustrative.
*   Renumber the open questions from Q1, add inline `[Q#]` markers, and close the Now-line question (already decided).
*   Name the "first paint" metric as FCP.
*   Rings are fixed at three bands, or the radius rule scales.
*   Contact goes on the starting board.
*   Tapping works on markers only.
*   Define a minimum marker text size.
*   Make the swing-feel check measurable: a first-time tester reaches the outer wall top unaided in 60 s.
*   Use "Skip to list" consistently.
*   Put Non-goals next to Goals.
*   Kevin decides the fallback trigger at the P1 checkpoint.

## Summary

| Category | Count |
|---|---|
| ESCALATE | 4 (E1–E4) |
| PROPOSE FIX | 16 plus nits |
| CONTEST | 0 |
