# Goldfish Annotated Review Report: PRD v8, round 2

Status: resolved (v8 round 2). E1: Kevin chose 3 ring models + signage. All fixes auto-accepted and applied in PRD v9.

**Target:** `docs/portfolio-revamp-prd.md` (v8, full file, 479 lines)

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Raw counts:**

| Severity | Count | By reviewer |
|---|---|---|
| Blockers | 5 | design 1, zoom_out 1, readiness 3 |
| Majors | 26 | |
| Nits | 31 | |

After merging duplicates, 15 issues remain. **The round is not clean.**

**Trend:** Blockers went from 7 to 5. The structure reviewer passed, with no Blockers.

---

## Escalation (owner decision)

### E1. Landmark models in P2
*   **Raised by:** zoom_out
*   **Scope:** §4.2, §13 P2, Q2
*   **Problem:** P2 is 3 sessions. Building 10 custom landmark models on top of the titans, the character and the town is the biggest scope risk.
*   **Option A (recommended):** P2 builds the 3 ring defaults (`watchtower`, `library`, `guild-hall`) and makes them distinct with signage and colour. The per-entry types become a stretch goal, built only if the budget allows. The data field stays, so nothing changes in `site.js`.
*   **Option B:** keep all 10 models in P2, and raise P2's budget to about 5 sessions.

---

## PROPOSE FIX

### 1. Blocker: the character can't climb a 40 m wall in P1
*   **Raised by:** zoom_out, design
*   **Problem:** A rope does no work. Jumping and running give about 1.6 m of height, so reaching a wall top needs an energy source.
*   **Proposed edit:**
    - **Reel-in is a P1 must-have.** While a line is held, the rope shortens at 14 m/s (*starting value*), as the moodboard's gear does.
    - **Boost** is taken off the cut list. It's the second energy source.
    - **Physics test:** a scripted input sequence from `start` reaches the top of the outer wall within 20 simulated seconds, on the real layout.

### 2. Blocker: the error boundary and loading screen sit in the lazy chunk
*   **Raised by:** readiness, zoom_out, design
*   **Proposed edit:**
    - **Static and outside the chunk:** `src/components/WorldGate.jsx` holds the `ErrorBoundary`, `Suspense`, `lazy(import World)` and `Loading`.
    - **`World`** reports failures through `onFail`:
      - `webglcontextlost`
      - a `try`/`catch` around the frame loop
      - `renderer.debug.onShaderError`, after checking it exists in r188
    - **Failure routes:** list each route to the "couldn't load" notice.

### 3. Blocker: the layout contract is incomplete
*   **Raised by:** readiness, structural, design
*   **Proposed edit:** Add to the layout output:
    - `board: { position, pad }`
    - `colliders: [{ kind: "box", min, max } | { kind: "wall", ring, radius, thickness, height } | { kind: "ground", radius }]`
    - `pad: { center, halfSize, top }`
    - node ids: `anchor.id`, slugs, `"start"` and `"board"` (the "centre" is the DevX pad)

    Add starting values for anchor and filler generation:

    | Item | Starting value |
    |---|---|
    | Wall-top anchors | 24 per wall, on the centreline |
    | Houses per ring | 30 / 20 / 10 |
    | House height | 8–16 m |
    | Roof anchors | 1 per house |
    | Start position | 40 m outside the outer wall |
    | Board offset | 10 m to the right of the start |
    | Ground disc | 340 m radius |

    Also:
    - The random generator is `mulberry32` with the constant `SEED = 2714`.
    - Line of sight is tested against walls and box colliders.
    - Colliders are data. Models render to their extents, so the P2 art can't change how the world plays.

### 4. Blocker: the physics and controls contracts can't be built
*   **Raised by:** readiness, structural, design
*   **Proposed edit:**
    - **State:**

      ```js
      state = {
        position, velocity,
        lines: { left: { anchorId, length } | null, right },
        grounded, lastPad, boostCooldown,
      }
      ```

    - **Intents** gain `aim` (a unit view vector).
    - **Input:** `toIntents({ keys: Set<code>, buttons, aim })`. `move` is in camera space, turned into world space with `aim`.
    - **Frame timing:** a pure `advance(state, intents, frameDt, world, acc)` clamps the frame and runs the 120 Hz `step` substeps. Tests cover `advance`.
    - **Ropes:** each rope is an inequality, |p − a| ≤ L. Two lines are two independent constraints.
    - **Speed:** capped at 60 m/s (*starting value*), with substeps sized so a step never moves more than the character's radius.
    - **Walls:** collide as an annulus, only below the wall height.
    - **Tunnelling test:** run at the speed cap.

### 5. Major: the anchor graph cost and design
*   **Raised by:** zoom_out, design
*   **Proposed edit:**
    - **The guided-travel graph is small:** the start, the board, the pads, and the 24 wall-top waypoints per wall, about 90 nodes. It runs a breadth-first search. Filler anchors serve free swinging only.
    - **The free-swing anchor lookup** uses a spatial grid.
    - **The connectivity test** covers guided travel. Free-swing reachability is covered by the climb test from Issue 1.

### 6. Major: `travelTo` has no contract
*   **Raised by:** readiness, zoom_out
*   **Proposed edit:**
    - **The pure planner** in `src/world/travel.js`:

      ```js
      planTravel(graph, world, fromPosition, targetId) → { hops: [{ from, to, duration }] } | { fade: true }
      ```

      - The hop is 0.6 s with a 6 m arc (*starting values*).
      - The starting node is the nearest node with line of sight.
    - **During travel:**
      - Player input is locked.
      - A new target replaces the current one.
      - The caller opens the card on arrival.
    - **`?world#slug`** fades straight to the target.

### 7. Major: the card reopens immediately after closing
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - A card opens on the *transition* into "landed".
    - A pad re-arms only after the character leaves it.
    - Spawning and resets never open a card.
    - Add a test for this.

### 8. Major: the starting board and the card's markup
*   **Raised by:** readiness, design, structural
*   **Proposed edit:**
    - **The board card** renders its own markup from `profile`, the Now line and `contactLinks`: an `h2`, no ids.
    - **Every card** uses `aria-label={title}`.
    - **The card** renders as a sibling of the list, inside `World`'s overlay.
    - **While a card is open**, the world HUD (Skip, Next, markers) is `inert`. Focus returns to the canvas container.
    - **Test:** add a board-card test.

### 9. Major: the list choice doesn't stick
*   **Raised by:** design
*   **Proposed edit:**
    - "Skip to list" writes `?list`. `?list` always opens the list.
    - The bare `/` stays world-first.
    - Add rows for `?world#<band>`, `?world#contact` and `?world#<unknown>`: the world opens with no card.

### 10. Major: reduced motion and device type aren't defined
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **Reduced motion:** `matchMedia("(prefers-reduced-motion: reduce)")`, read once in `App`.
    - **Device type:** touch mode is `matchMedia("(pointer: coarse)")`, read once in `World`.
    - **"Next"** shows on every device.
    - **Hint copy:**
      - desktop: "Hold Q/R or mouse to grapple · E to open · L for the list"
      - touch: "Tap a sign to swing there · Next ›"
    - **Tests:** `test/setup.js` gets a default `matchMedia` stub.

### 11. Major: the bundle check is underspecified
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **The script** is `scripts/bundle-size.mjs`, run as `npm run size`. It reads `dist/.vite/manifest.json`, with `build.manifest: true` set in `vite.config.js`.
    - **The world size** is the World entry plus every chunk it imports that the main entry doesn't. Gzip it with `node:zlib`, and exit with an error over 350 KB.
    - **Also assert** that the main entry contains no three.js.

### 12. Major: missing files and ProjectEntry without a number
*   **Raised by:** readiness, structural
*   **Proposed edit:** Add these to §9:
    - `src/lib/styles.js` and `Ground.jsx`, to fix stale comments
    - `index.html` and `index.css`: drop Cinzel, `.inscription` and `--font-display`, because the list now uses plain headings
    - `test/setup.js`, `vite.config.js` and `scripts/bundle-size.mjs`
    - `travel.js` and `WorldGate.jsx`

    `ProjectEntry` without a `number` renders no number `<span>` and a single-column grid. Add a test case for it.

### 13. Major: E targeting and markers
*   **Raised by:** design
*   **Proposed edit:**
    - **E picks** the marker whose projected point is nearest the screen centre, within 120 px.
    - **"Within 20 m"** is measured to the pad.
    - **Markers of rings beyond the next one** fade out.
    - **The marker container** is `aria-hidden`.

### 14. Major: touch scroll behind the world
*   **Raised by:** design
*   **Proposed edit:** In world mode, the canvas container has `touch-action: none` and the body doesn't scroll.

### 15. Nits (merged)
*   **Phone fallback ladder:**
    - Drop only decoration that has no anchors.
    - Start the fps window after warm-up.
    - P3 sets the final thresholds from measurements.
*   **Pointer lock:** retry after a temporary rejection.
*   **The "Incoming" scaffolding:** P2 copy, triggered by `meta === "Incoming"`.
*   **"Next" order:** the board, then the landmarks in ring order, wrapping around.
*   **E with several candidates:** the crosshair beats distance.
*   **Slugs:**
    - A slug must not be empty, and a data test checks this.
    - Drop the `slug` override field. It's speculative, so add it on the first rename.
*   **Unknown `landmark` values:** the data test fails. Drop the runtime fallback, and keep the ring default for a missing field.
*   **Draw calls:** the budget includes the shadow pass.
*   **Wording:**
    - Use the future tense for the IP scan.
    - Mention v7 in the status line.
    - Use bold **[Q#]** markers.
    - "Unique headings" is checked in list mode only.
*   **Declined:** moving low-level detail out of the PRD. The readiness reviewer needs it.

## Summary

| Category | Count |
|---|---|
| ESCALATE | 1 (E1) |
| PROPOSE FIX | 14 plus nits |
| CONTEST | 0 |
