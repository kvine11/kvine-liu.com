# Goldfish Annotated Review Report: PRD v9, round 3

Status: resolved (v9 round 3). No escalations; all fixes auto-accepted by Kevin and applied in PRD v10.

**Target:** `docs/portfolio-revamp-prd.md` (v9, full file, 541 lines)

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Raw counts:**

| Severity | Count | By reviewer |
|---|---|---|
| Blockers | 2 | readiness 2 |
| Majors | 25 | |
| Nits | 35 | |

After merging duplicates, 14 issues remain. **The round is not clean.**

**Trend across rounds:**

| Round | Blockers |
|---|---|
| 1 | 7 |
| 2 | 5 |
| 3 | 2 |

Structure, scope and design all reported no Blockers. Both Blockers are geometry problems, and three reviewers found them independently.

---

## PROPOSE FIX

### 1. Blocker: walls block line of sight to their own top anchors
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **Anchor placement:** wall-top anchors and waypoints sit 1 m above the parapet, at y = H + 1.
    - **Line of sight:** the test ignores the collider that owns the target anchor.
    - **Scope:** both rules apply to firing in physics and to travel.
    - **Test:** the start sees at least one outer wall-top anchor.

### 2. Blocker, plus Majors: the travel graph is disconnected, and a graph isn't needed
*   **Raised by:** readiness, zoom_out, design, structural
*   **Proposed edit:** Replace the graph and its breadth-first search with a **radial route rule** in `travel.js`.
    - **Route:** from the current position:
      1. Go up to the nearest wall-top waypoint.
      2. Hop along the wall top to the target's angle.
      3. Hop over each wall to be crossed.
      4. Drop onto the target pad.
    - **No missing paths:** a route can't be missing by construction. The fade is used only for reduced motion and deep links.
    - **Hop length:** long hops split into arcs of at most 60 m each.
    - **Angles:**
      - The start is at θ = 0.
      - Each ring's landmarks start at a half-slot offset (ring index × 0.5 slot), so markers don't line up across rings.
    - **Tests:** the connectivity test becomes "every planned hop ≤ 60 m and in line of sight".

### 3. Major: contract gaps
*   **Raised by:** all four reviewers
*   **Proposed edit:**
    - **Vectors and ids:**
      - Vectors are plain `[x, y, z]` arrays.
      - Anchor ids are `wall-<ring>-<i>`, `roof-<n>`, `post-<n>` and `titan-<n>-l|r`.
      - Slugs must not be `start` or `board`.
    - **Travel:** `planTravel(world, fromPosition, targetId, { reducedMotion })`. The first hop's `from` is a position.
    - **Physics state** gains `armedPads`. `step` and `advance` return `{ state, events }`, with events `{ type: "landed", padId }` and `{ type: "reset" }`.
    - **Arrival:** reaching a pad by travel disarms it, which fixes the card reopening after travel.
    - **Intents:** carry `aim`, and the move direction's yaw comes from `aim`.
    - **Anchor list:** `layoutWorld` returns the anchors and physics scans them linearly. There is no spatial grid.
    - **Code blocks:** fenced as `text`.

### 4. Major: dimensions and placement rules
*   **Raised by:** readiness, design
*   **Proposed edit:** Add to the starting-value table:

    | Item | Starting value |
    |---|---|
    | Landmark footprint | 14 × 14 m |
    | Landmark height (watchtower / library / guild hall) | 22 m / 14 m / 12 m |
    | Pad | The roof, half-size 7 m |
    | House footprint | 8–12 m |
    | House placement | ≥ 10 m from wall faces, start and board; no overlap |
    | Titans | 25 m tall |
    | Board | 4 × 3 m on a 6 × 6 m pad |
    | Marker height | Wall height + 8 m |

    Also:
    - **Running out of room:** if the layout runs out of space, it makes 20 bounded retries, then places fewer houses.
    - **Test:** a test with 8 entries per ring.

### 5. Major: test stability
*   **Raised by:** design, zoom_out
*   **Proposed edit:**
    - Independent random streams per feature (start field, each ring's houses, titans), so the start field never depends on entries.
    - The climb test runs against a fixed fixture layout. It checks the capability itself: reeling in on a wall-top anchor from below lifts the character to the wall top.

### 6. Major: P1 scope
*   **Raised by:** zoom_out
*   **Proposed edit:** Move these to P3:
    - the shader-error route
    - the fps fallback ladder
    - drag-to-look
    - camera pull-in
    - E's "nearest pad" second rule
    - wandering titans

    When the fps ladder is built in P3:
    - **Implementation:** it uses drei `<PerformanceMonitor>`.
    - **When it counts:** only visible, unpaused frames.
    - **Devices:** it runs on every device.

    Also:
    - The WebGL probe uses `failIfMajorPerformanceCaveat` and releases its context.
    - The docs rewrite moves to the end of P1.
    - P1 step 1 ships a placeholder `World.jsx` (a bare `<Canvas>`), so the build and the size check pass.

### 7. Major: pointer lock
*   **Raised by:** design
*   **Proposed edit:**
    - When pointer lock is released with no card open, the world pauses with "Click to resume".
    - No drag-to-look in P1. P3 adds it only for a missing API.

### 8. Major: component interfaces and the modal
*   **Raised by:** readiness
*   **Proposed edit:**
    - **"Skip to list":** lives in `WorldGate`, above `Loading` and `World`.
    - **Card state:** `World` owns `openCard`.
    - **Props:**

      | Component | Props |
      |---|---|
      | `World` | `onFail`, `onList`, `target`, `reducedMotion`, `onCardChange` |
      | `WorldGate` | applies `inert` to the HUD while a card is open, using `onCardChange` |

    - **Dialog:** native `<dialog>` with `showModal()`.
      - Focus lands on ✕.
      - On close, focus returns to the labelled world wrapper (`tabIndex={-1}`, not `aria-hidden`). Only the canvas and markers are `aria-hidden`.
      - `test/setup.js` stubs `showModal` if jsdom lacks it.
    - **World mode:** the list gets `hidden`, and stays in the DOM.

### 9. Major: bundle-size method
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **Finding the World entry:** use the manifest key `src/world/World.jsx`. If it's missing, exit non-zero.
    - **Chunk set:** walk static `imports` transitively, then subtract the main entry's transitive set.
    - **three.js check:** fail if any main-side chunk's text contains `isWebGLRenderer`.
    - **Test:** a small fixture test of the script.

### 10. Major: E and "Next" rules
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **The functions:** `pickTarget(markers, camera)` and `nextStop(lastId, world)` go in `travel.js`, with tests.
    - **E:**
      - Only markers in front of the camera count.
      - With nothing in range, E does nothing.
    - **"Next":** continues from the last visited stop. On desktop it's bound to N.
    - **L:** handled by `World`'s key listener.

### 11. Major: URLs after a failure and when switching
*   **Raised by:** readiness
*   **Proposed edit:**
    - **"Enter the world":** hidden without WebGL.
    - **After a failure:** `replaceState` to `?list`.
    - **Switching to the list with a card open:** sets the hash to that slug.
    - **Unmounting:** switching to the list unmounts `World`.
    - **Loading screen:** stays up until the first rendered frame.

### 12. Nits (merged)
*   **IP scan:** case-insensitive, whole-word, also covers `.json`.
*   **The `landmark` field:** drop it until the first per-entry model exists. The 3 ring models need no field.
*   **Outlines:** use drei `<Outlines>`.
*   **Tests:** name `photos` and `years` in the test table.
*   **The moodboard path:** src/ must not mention it (the existing test enforces this).
*   **Reel-in:** stops at a minimum rope length of 2 m.
*   **Boost:** adds to velocity.
*   **Holding a line with no anchor:** retries only on press.
*   **Physics in touch mode:** runs for gravity and resting.
*   **Bottom sheet:** below `md`.
*   **List headings:** use `text-ink` sans at 24 px.
*   **`Reveal`:** gets `motion-reduce:`.
*   **Model files:** list them as exact paths.
*   **Diagram:** fix the alignment.
*   **Headings:** the phases and the §11 sub-blocks become H3s.
*   **Status bullets:** one pattern for all three.
*   **§14 sizes:** marked approximate.

## Summary

| Category | Count |
|---|---|
| ESCALATE | 0 |
| PROPOSE FIX | 11 plus nits |
| CONTEST | 0 |
