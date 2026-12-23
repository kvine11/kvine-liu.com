# Goldfish Annotated Review Report: PRD v10, round 4

Status: resolved (v10 round 4). Kevin chose "apply fixes, then build"; the loop ended at round 4 of 5 (not converged: 0 Blockers, Majors were code-level detail). All fixes applied in PRD v11.

**Target:** `docs/portfolio-revamp-prd.md` (v10, full file, 623 lines)

**Reviewers:** design_critic, structural, zoom_out and implementation_readiness. All four completed.

**Raw counts:**

| Severity | Count | By reviewer |
|---|---|---|
| Blockers | 0 | |
| Majors | 29 | design 8, structural 5, zoom_out 4, readiness 12 |
| Nits | 34 | |

After merging duplicates, 13 issues remain. **The round is not clean**, but it is the first round with no Blockers.

**Trend:**

| Round | Blockers |
|---|---|
| 1 | 7 |
| 2 | 5 |
| 3 | 2 |
| 4 | 0 |

Most of the remaining Majors ask for code-level detail: integrator order, push-out rules, the arc formula, prop signatures.

---

## PROPOSE FIX

### 1. Real bug: the `test/setup.js` stubs crash node-environment tests
*   **Raised by:** readiness
*   **Proposed edit:** Guard the stubs with `if (typeof window !== "undefined")`. Node tests opt out with `// @vitest-environment node`.

### 2. Real bug: the loading screen unmounts early
*   **Raised by:** readiness
*   **Proposed edit:**
    - `WorldGate` holds a `ready` state and renders `Loading` as an overlay until `onReady` fires.
    - The placeholder `World` calls `onReady` on its first frame.
    - After a 15 s timeout, it calls `onFail`.

### 3. Real bug: switching to the list fires the failure route
*   **Raised by:** design
*   **Proposed edit:**
    - Remove the `webglcontextlost` listener on unmount, and ignore events after unmount.
    - App test: switching to the list shows no notice.

### 4. Design gap: free swinging can't reach the watchtower pads
*   **Raised by:** design
*   **Proposed edit:**
    - Every landmark gets a **flagpole anchor** 6 m above its pad, with `collider` set to the landmark box.
    - Test: every pad has an anchor within 60 m, in line of sight, from a point above it.

### 5. Design gap: landing has no friction model
*   **Raised by:** design, readiness
*   **Proposed edit:**
    - Ground friction stops the character in 0.3 s with no input held (*starting value*). Ground acceleration ramps to run speed in 0.15 s. Air control is 30% of ground (*starting values*).
    - `landed` fires on the first tick in the combined state (grounded, on an armed pad, slow) after any tick outside it.
    - Test: a 20 m/s horizontal landing emits exactly one `landed`.

### 6. Card state, the modal, keys and focus
*   **Raised by:** all four reviewers
*   **Proposed edit:**
    - **Drop the manual `inert`.** `showModal()` provides it.
    - **Callbacks:**
      - World calls `onCardChange(slug | "board" | null)` → WorldGate → App.
      - `onList(slug | null)` passes the open slug up.
    - **Dialog placement:** portaled to `document.body`.
    - **Keys while a card is open:** only Esc, ✕ and L act.
    - **Input reset:** `keys` and `buttons` clear on pause, card open, `blur` and `visibilitychange`.
    - **Focus:**
      - Switching to the list focuses the target entry, or the `h1`.
      - Entering the world focuses "Skip to list".
    - **Esc:** the card handles Esc in `onKeyDown`, so the test doesn't depend on jsdom's `cancel`.

### 7. Route rule precision
*   **Raised by:** structural, readiness, design
*   **Proposed edit:**
    - **`ringOf(position)`:** a radius test. A wall top counts as the ring inside that wall.
    - **Which wall to climb:** inward and same-ring routes climb the **inner** wall of the current ring. Outward routes climb the outer wall. The start-field ring climbs the outer wall.
    - **Moving along a wall:** one hop per adjacent waypoint, done on the innermost wall the route touches.
    - **Same start-field ring** (start ↔ board): one direct hop.
    - **The final descent:** a hop to 4 m above the pad, then a vertical drop.
    - **The curve:** `hopPosition(hop, t)` is a parabola with its apex 6 m above the higher end, at the horizontal midpoint.
    - **From free roam:** the first hop goes straight up to 2 m above the tallest collider within 15 m, before the arc.
    - **Tests:**
      - from a ground point next to a house
      - wall colliders included
      - each route's own pads excluded

### 8. Physics state at mode boundaries and in each tick
*   **Raised by:** readiness, design
*   **Proposed edit:**
    - **State:** gains `prevIntents`. Fire, jump and boost act on the press edge.
    - **Each tick:** semi-implicit Euler, in the order forces → integrate → ropes → collisions → grounded. When a rope goes taut, the outward radial velocity is removed.
    - **Push-out:**
      - Boxes and walls push along the minimum-penetration axis.
      - Within 0.5 m of a top surface, they always push up.
      - "Grounded" means resting on the ground, a box top or a wall top.
    - **During travel and pause:**
      - lines clear, velocity is zero and `carry` resets
      - `advance` is suspended
      - arrival sets `lastPad`, and `disarm(state, padId)` is exported
    - **Speed:** the invariant is speed cap ÷ 120 ≤ radius. The test reads the configured cap.
    - **Firing a line:** the pick cone is 25° from the camera's forward direction (*starting value*).
    - **Touch mode:** physics doesn't run.

### 9. Layout details
*   **Raised by:** readiness, design, structural
*   **Proposed edit:**
    - **Angles:** `position = [r cos θ, y, −r sin θ]`. Wall anchor *k* sits at θ = k × 15°.
    - **The start** is 40 m from the outer wall's centreline.
    - **Random-stream offsets:** start field +1, titans +2, ring *i* houses +10+*i*.
    - **Titans:**
      - placed before houses, keeping 20 m clear of pads and walls
      - collider: a box 6 × 6 × 25 m
    - **Posts:** colliders are 0.5 m boxes. The posts are placed 15–30 m in front of the start.
    - **Anchor colliders:** wall anchors carry their wall collider. Roof and flagpole anchors carry their box.
    - **Houses:**
      - `houses: [{ collider, anchorId }]`
      - yaw is a multiple of 90°
      - width and depth are drawn independently, from 8 to 12 m
      - the roof anchor sits at the roof's centre plus 1 m
    - **`filler`** holds only decoration without colliders: trees and chimneys.
    - **The inner ring** holds 6 houses (a realistic count).
    - **Board pad:** top at 0.5 m.
    - **Pure input:** `pickTarget` takes `{ id, screen: [x, y], inFront }` already projected by World.
    - **Unvisited "Next":** `nextStop(null)` returns the board.

### 10. Bundle script interface
*   **Raised by:** readiness, zoom_out
*   **Proposed edit:**
    - **The function:** `export function checkBundle(distDir) → { ok, worldBytes, errors }`, with a CLI wrapper. The npm script is `"size": "node scripts/bundle-size.mjs"`.
    - **The main entry** is the `isEntry` key. Only JS files count.
    - **The test:** keep only the "missing World entry fails" case, with its fixture at `test/fixtures/bundle/`.
    - **`isWebGLRenderer`:** documented as a heuristic.

### 11. NavBar interface and URL edge cases
*   **Raised by:** readiness, structural
*   **Proposed edit:**
    - **NavBar props:** `webgl` and `onEnterWorld()`.
    - **"Enter the world"** carries the current entry's slug hash, if one is in view. This gives `?world#slug` a real producer.
    - **`?list`** wins over `?world`.
    - **`#start` and `#board`** behave as unknown hashes.
    - **The §7.3 table** gets three columns: capable, reduced motion and no WebGL.
    - **Detection:** read in a `useState` initializer.

### 12. P1 safety net
*   **Raised by:** zoom_out, design
*   **Proposed edit:**
    - The end of step 2 is a mergeable checkpoint.
    - The fallback decision triggers if the feel check fails or the 4 sessions are spent, whichever comes first.
    - P1 gets a simple camera pull-in against the wall annulus only.

### 13. Nits (merged)
*   **Cards:**
    - The entry card gets a hidden `h2` title.
    - The board card's label is "About Kevin".
*   **`Reveal`:** `motion-reduce:translate-y-0 motion-reduce:transition-none`.
*   **Stale comments:**
    - Point them at the v6 archive.
    - Rewrite Ground.jsx's P2 note.
*   **`BoardCard` links:** `rel="noreferrer"`.
*   **Numbering convention:** unmarked numbers that are tunable (the 60 m range, the 120 px pick radius, the 2 m/s landing speed, −20 m, the clearances) get marked as *starting values*.
*   **The IP scan:** the folders are named.
*   **Waypoints:** derived from the wall anchors.
*   **The real-layout sight check:** moved to `layout.test`.
*   **File paths:** §9 uses full paths.
*   **`setup.js`:** marked Modify.
*   **Headings:** Goals and Non-goals are made adjacent.
*   **Desktop resolution:** DPR is capped at 2.
*   **Ring models:** instanced with `instanceColor`.
*   **`Loading`:** gets a row in §8.2.
*   **`Hint`:** gets a `dismissed` prop.

## Summary

| Category | Count |
|---|---|
| ESCALATE | 0 |
| PROPOSE FIX | 12 plus nits |
| CONTEST | 0 |
