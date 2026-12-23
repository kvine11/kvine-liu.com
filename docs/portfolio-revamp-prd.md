# Portfolio Revamp PRD: "Inside the Walls" (interactive 3D), v14

## Status and history

- **v21** (2026-12-23): the list view is a descent through the walls: a Roster of every entry on the
  first screen, one parchment band per wall from outer to centre, and a ring plan at `lg` that zooms
  to the wall in view. Skills show in the list. §5.5, §9 and §12 updated; design in
  `docs/designs/list-revamp.md`.
- **v20** (2026-12-22): swings never pass through anything. The planner clears the models as drawn (`solids`,
  `roofAt`), not the simple colliders. §5.2 and §5.3 updated.
- **v19** (2026-12-22): the world opens on the notice board with About Kevin showing, not in the field. That card isn't
  modal, so Skip to list, Places and Next work beside it. Deep links still open at their landmark.
  Job Agent shows three screens of its dashboard, on invented postings.
  Skills leave the blurbs: every entry that has them shows them on its landmark's boards, and nowhere else visible.
- **v18** (2026-12-22): the Places tab and panel, the signs and the bottom bar are liquid glass (`.glass`). On hover
  the tab melts into its panel and a sign fades to show its landmark. Info cards and their chips are glass too; the list stays printed notices.
  Cards hug their content (width too, up to 560px). BruinPlan shows three screens of what Kevin built, on invented data.
  Rove Miles goes back to its original one-line description.
- **v17** (2026-12-22): Kevin's "Improvements" notes. Rove Miles, BruinPlan and Job Agent get in-depth
  descriptions, and their landmark boards list skills. ProbatAI links to probat.ai. GRC loses the Halloween
  fundraiser and embeds the Beli deck. The Now line is hand-written (`profile.now`). The board card loses its
  closing instructions. A card is as tall as its content, not the full window. Where older text differs, v17 wins.
- **v16** (2026-12-22): **every landmark is about its entry, and the interface has its own type.** The three
  building models stay, one per ring. On each terrace, in front of the landing spot, stands a set piece
  modelled from what the entry's site or repo says (`kit-<slug>` in `scripts/world-models.py`; colour and
  lettering in `src/world/themes.js`): scaffolding (ProbatAI), a glider and departures board (Rove Miles),
  robot, smoker and season pennants (FRC), a degree audit under a lens (BruinPlan), a sorting office (Job
  Agent), a small machine asking a big one (ARIA), seven columns for seven committees (UBS), a temple front
  with party lights (Delta Sigma Pi), a globe and growing bars (GRC), a commit graph and workbench (DevX).
  No logos or crests. A new entry works without one, but the test asks for it. "Skip to list" sits in the
  bottom bar where "Drag to look around" was; that hint is now on the board card. Type: Grenze Gotisch for
  headings, Grenze for entry titles, Alegreya for text, Alegreya Sans for labels. Panels look like printed
  notices (`.dispatch`). None of it copies the show's lettering. Where §2, §4.2, §5.1 or §6 differ, v16 wins.
- **v15** (2026-12-22): **a painted background, with only the scout inked** (Kevin: v14 still read as
  blocky). Fixed **hazy late afternoon**; the drift to golden hour is gone. The world is shaded in
  soft washes and passed through a brushwork filter (`Ink.jsx`; skipped on touch devices); cel bands
  and ink lines belong to the scout alone. Muted cream, umber, olive and clay palette. Landings turn
  to look along the rooftops (`viewAlong`), and the centre ring's turn in to the keep. New original
  pieces after real walled towns such as Nördlingen and Rothenburg: a roofed timber walk and round
  watch towers on every wall, paved and planked terraces. The giants became **stone lantern-keeper
  statues** in the same places, with the same anchors. Kevin asked for recognisable places from the
  show; §3 stands, so the town is our own design. Where v13, v14, §4.3 or §14 say otherwise, v15 wins.
- **v14** (2026-12-22): **models come from Blender, and the world moves** (Kevin's request). Houses,
  bell towers, the three landmarks, the keep, the gate, windmills, trees, giants, the notice board
  and the cumulus are ours, built by `scripts/world-models.py` (`npm run models`) and shipped as
  `src/world/models/town.glb` (≈770 KB) and `clouds.webp` (≈100 KB). This lifts the "no model or
  texture files" rule for files **we author**; outside files are still out, and §3 is unchanged.
  Ambient motion runs in shaders off one clock (`src/world/paint.js`): drifting, billowing clouds and
  their shadows, a 4-minute drift from blue afternoon to golden hour and back, chimney smoke,
  windmills, bells, wind in trees and grass, birds, petals, flickering windows, giants breathing. The
  start moved out to 118 m, so the first view takes in the wall, the gate and the sky. Where §1.4,
  §2, §4 or §14 say otherwise, v14 wins.
- **v13** (2026-12-21): the look becomes **anime-painted** (Kevin's choice): cel-shaded materials
  over code-painted textures, one full-screen ink-line pass (`src/world/Ink.jsx`), a blue
  late-afternoon sky with painted two-tone cumulus, a dense town (≈400 jettied half-timbered houses
  and 9 bell towers, cobbled ground inside the walls), and an **original scout** character. Kevin
  asked for the show's backgrounds and a recreation of its lead character; both are out under §3,
  so the references guide mood only. Where §4.3 below says PBR, image lighting or golden-hour dusk,
  v13 overrides it.
- **v12** (2026-12-21): two decisions by Kevin after playing the first build. **Movement is guided
  only**: no WASD or free grapple physics; you pick an activity (sidebar, sign, Previous/Next) and
  the character swings there. **The look is painterly-realistic**, not low-poly or toon: PBR
  materials over textures painted in code, a painted dusk sky that lights the scene, sculpted
  terrain, and a grapple swing modelled on the genre (pendulum dip, release, flight). §1, §2, §4.3,
  §5, §8, §9 and §12–§15 are rewritten to match; free swinging is recorded in §14.
- **v11** (2026-12-21): the build spec, revised after Goldfish review round 4. The review ended
  there by Kevin's choice (0 Blockers left; remaining gaps get settled in code and folded back in).
- **v7–v10** (2026-12-21): the first 3D drafts. Their reviews are in `docs/reviews/`.
- **v6** (2026-12-21): "The Walls", a themed scrolling page. It kept the original site's document
  layout, which was the wrong scope: the goal is an interactive world, not a styled page. Archived at
  `docs/archive/portfolio-revamp-prd-v6-the-walls.md`.

Source: Kevin's Google Doc
[Personal Portfolio PRD](https://docs.google.com/document/d/1455Rc80rC4Y2CNrXXDhbvgAbIJvIqa4Ji68xKA-P7Jc/edit)
and its sketch of three concentric walls.

Owner: Kevin Liu. Open questions are marked **[Q#]** where they come up and are collected in §16.
Numbers marked *starting value* are tuned during their phase.

## 1. Problem, goals and non-goals

### 1.1 Problem

The current site is a text document. It lists the work but has no identity and shows nothing of
Kevin's life in UCLA organizations. Kevin wants a portfolio people remember, in the spirit of the
interactive personal sites on Awwwards.

### 1.2 Goal

A 3D world, inspired by a well-known anime's walled-city setting, that a visitor tours as a small
figure of Kevin:
- **Three concentric walls**, one ring per section, as in the sketch: **Experience** (outer),
  **Projects** (middle), **Organizations** (center).
- **Swinging.** The visitor picks where to go; the character gets there by firing twin grapple
  cables at wall tops, roofs, flagpoles and titans and swinging from one to the next (§5.3).
- **Landmarks.** Each portfolio entry is a landmark in its ring. Landing on it opens an **info card**
  with the entry's title, role, years, description, tags, links and photos.
- **Moving inward** means swinging over a wall into the next ring. Movement is always guided: there
  is no free running or steering (§5).
- **A list view** for anyone who wants to skip the world: every entry as a plain, readable page.

### 1.3 Success means

- **A recruiter gets to the facts fast.** "Skip to list" is visible from the first frame, including
  the loading screen, and every entry's text is in the DOM from first render.
- **Any activity is two clicks away.** From any point, one click in the sidebar or on a sign starts
  the swing there, and every trip takes under 10 s (a travel test enforces it).
- **It reads as craft, not fan art** (§3).
- **Adding content needs no 3D work.** A new entry is a `site.js` edit and gets its ring's landmark
  automatically. It doesn't move the start field or break the travel tests.
- **It meets the §11 performance budgets.**

### 1.4 Non-goals

- Mini-games or activities on landmarks (cards only).
- Multiplayer, saves, scores.
- Sound and music.
- Models or textures made by anyone else, or anything traced from the moodboard.
- A CMS. Content stays in `site.js`.
- SSR or prerendering.
- More than three rings.

## 2. Decisions (2026-12-21)

| Decision | Choice |
|---|---|
| Format | A 3D world toured by guided travel. The original site's layout survives only as the list view |
| First view | Capable devices open the **world**, behind a short loading screen. The list opens first without capable WebGL, with `?list`, or if the world fails to load (§7). With reduced motion the world opens still (Kevin, 2026-12-23) |
| Movement | **Guided only** (decided 2026-12-21). A sidebar lists every activity; picking one, or clicking its sign, swings the character there. Previous / Next (buttons and ← →) step through them in order. Drag to look around. No WASD, jumping or free grapple physics |
| Landing on a landmark | A **modal** info card opens on arrival. No mini-games |
| List view | Always reachable through "Skip to list". Keeps the nav bar |
| Rings and order | Experience (outer): ProbatAI, Rove Miles, FRC. Projects (middle): BruinPlan, Job Agent, ARIA. Organizations (center): UBS, DSP, GRC, DevX. The sketch's order wins |
| Landmark models | **Three building models, one per ring, each with its entry's own set piece (v16)** (watchtower, library, guild hall), told apart by sign, colour and small props. Per-entry models are a stretch goal (§4.2) |
| 3D assets | Ours, in an anime-painted style: models built in Blender by a script in the repo (v14), cel-shaded materials, textures painted in code at load, ink outlines, a painted sky, sculpted terrain. No outside model or texture files, and nothing from the show |
| Titans | Original designs of our own. No show characters |
| World name | No "Paradis" or other in-world names from the show. Places use the section names |
| Character | An original scout, a cartoon Kevin (not any show character): short side-parted black hair, dark brown eyes, slate coat with brass buttons, one satchel strap, charcoal trousers, tall cuffed boots, and a full green cloak (hood down, parchment border, our own "K" monogram). A brass-and-steel winch, two round tanks and hand grips; no blades |
| Entries dropped | Calorie Tracker, Micrograd, Li-Ion Battery Degradation |
| Photo consent | Everyone pictured has agreed to publication |
| Theme switch | Removed |
| Deploy | Each phase is built on a branch and reviewed locally by Kevin before it merges to `main` or deploys |

## 3. IP guardrails

The site is public and aimed at recruiters, so it is *inspired by* the setting and never copies it.

- **Allowed:** concentric stone walls, a medieval town, grapple-line swinging, a soldier with a
  harness, cape, belts and gas canisters, original giant "titan" figures, the earthy moodboard palette.
- **Not allowed:**
  - any character from the show, or a likeness of one (including the named titans)
  - the Survey Corps emblem or any faction emblem
  - the show's logo or title type, screenshots, frames or music
  - in-world proper nouns as page copy ("Paradis", "Wall Maria/Rose/Sina", "Survey Corps")
- **Motion.** The swing is built from how grapple swinging works in general (fire, pendulum dip,
  release, flight), not traced or timed from any footage of the show.
- **Titans** are friendly, non-gory, with original faces and proportions. Nothing is cut,
  eaten or killed.
- **Moodboard.** The moodboard folder is git-ignored mood reference. Nothing in it is shipped, traced
  or textured from, and no file under `src/` names its path (the existing `site-data` test fails if
  one does).
- **Automated guard (added in P1).** `test/site-data.test.jsx` already walks `public/`, `src/` and
  `index.html`. P1 adds `.json` to its extensions (`.js .jsx .css .html .svg .json`) and makes it
  fail if any of those files contains, case-insensitively and as whole words, any of: "Paradis",
  "Survey Corps", "Wall Maria", "Wall Rose", "Wall Sina".

## 4. The world

### 4.1 Layout

Illustrative only, not to scale:

```text
                 ┌──────────────── Experience ───────────────┐
                 │   ProbatAI ·                    · FRC     │
                 │        ┌────────── Projects ─────────┐    │
                 │        │  BruinPlan ·      · ARIA    │    │
                 │        │      ┌──── Orgs ────┐       │    │
                 │        │      │ UBS · · DSP  │       │    │
                 │        │      │ GRC · · DevX │       │    │
                 │        │      └──────────────┘       │    │
                 │        │      · Job Agent            │    │
                 │        └─────────────────────────────┘    │
                 │   · Rove Miles                            │
                 └───────────────────────────────────────────┘
                     start field and starting board (outside the outer wall)
```

- **Coordinates.** Y is up, units are metres, the world is centred on the origin. Vectors are plain
  `[x, y, z]` arrays, so the pure modules need no three.js. A point at radius r, angle θ and height y
  is `[r cos θ, y, −r sin θ]`.
- **Ring of a position.** `ringOf(position)` compares the horizontal radius with the wall radii. A
  point on a wall top counts as the ring inside that wall; outside the outer wall is the start field.
- **Rings.** Exactly three, from the three bands in `site.js`: band 0 is the outer ring and band 2 is
  the centre.
- **Landmark placement.** Landmarks sit at the radial midpoint between their ring's wall and the next
  wall in (the centre ring uses 0.5 × its wall radius), spread evenly by angle in entry order. Ring
  *i*'s first landmark sits at θ = (i × 0.5 + 0.5) × slot, where slot = 360° / its entry count, so
  markers in neighbouring rings don't line up. Adding an entry re-spaces its ring with no hand
  placement. At most **8 landmarks per ring**; a data test enforces it.
- **Open slots.** An untitled entry (`{}`) gets no landmark and takes no angle slot. It still renders
  as "Coming soon" in the list view.
- **Generation.** Seeded with `mulberry32`. Each feature draws from its own stream, seeded from
  `SEED = 2714` plus a fixed offset: +1 (unused since the start-field posts went), titans +2, ring *i*'s houses +10+*i*. So adding
  an entry moves only its own ring's houses, never the start field. Tests pass `SEED` explicitly.
- **Placement order and clearances.** Titans first (20 m clear of pads and wall faces), then houses
  (12 m clear of every pad, 10 m clear of wall faces, titans, the start and the board, no overlaps).
  Anything that can't be placed after 20 tries is dropped.
- **Houses.** Width and depth drawn independently from the footprint range; yaw is a multiple of 90°,
  so colliders stay axis-aligned boxes. The roof anchor sits 1 m above the roof's centre.
- **Anchors and their colliders.** Wall anchor *k* sits at θ = k × 15° and carries its wall's
  collider. Roof, flagpole and titan anchors carry their own box. The travel waypoints are the wall
  anchors, and every anchor is a place a swing's cables can hook (§5.3).
- **Start.** The visitor starts at θ = 0, 40 m out from the outer wall's centreline, facing it.
  Markers float above the wall tops (drawn without occlusion), so the Experience signs are visible
  from the start.

*Starting values:*

| Item | Value |
|---|---|
| Wall radius (outer / middle / inner) | 260 m / 160 m / 70 m |
| Wall height, thickness | 40 m, 6 m |
| Wall-top anchors | 24 per wall, evenly spaced, **1 m above the parapet** (y = 41 m), on the centreline |
| Landmark footprint | 14 × 14 m; height 22 m (watchtower), 14 m (library), 12 m (guild hall) |
| Pad | The landmark's roof, half-size 7 m |
| Flagpole anchor | One per landmark, 6 m above the pad, in its corner (1.5 m in from both edges), clear of where the character lands |
| Houses per ring (outer / middle / inner) | Up to 320 / 190 / 45 (≈400 fit), 1.2 m apart; footprint 7–11 m; 9–19 m tall; ground floor plaster, jettied timber upper storey, steep tile roof; one roof anchor each |
| Bell towers per ring | 5 / 3 / 1, placed before houses; 6 × 6 m, 24–30 m tall, with a belfry and slate spire |
| Keep (centre) | 19 × 19 m box, 68 m tall, no card: the skyline's landmark |
| Titans (outer ring) | 3 standing, 25 m tall, a 6 × 6 × 25 m box collider, one anchor on each shoulder |
| Start position | 118 m out from the outer wall's centreline, at θ = 0 |
| Starting board | 4 × 3 m, on a 6 × 6 m pad whose top is 0.5 m high, 10 m to the right of the start |
| Clearances | as above (12 m, 10 m, 20 m; 20 tries) |
| Marker height | Wall height + 8 m |
| Ground | Flat inside the walls and along the start lane; hills beyond; mountains from 1,000 m to the 1,900 m edge |

### 4.2 Landmarks

Each ring has one model. Every landmark in a ring uses it, told apart by its **sign** (the entry
title), a **colour** for the roof and banners, and **small props** (P2).

| Ring | Model |
|---|---|
| Experience | Watchtower |
| Projects | Library |
| Organizations | Guild hall |

- **Stretch goal [Q2].** Per-entry models (a seated titan for Rove Miles, a workshop for FRC, an
  observatory for ARIA, and so on) are added only if P2 has budget left. The first one adds an
  optional `landmark` field to `site.js` and its data test; nothing else changes shape.
- **ProbatAI** shows scaffolding while its `meta` is "Incoming" (a P2 prop).
- **Every landmark** has a **landing pad** (its flat roof), a box collider, a **flagpole anchor** in
  a pad corner, and a **marker**: the entry title on a parchment label at marker height, at least
  14 px tall on screen. Clicking a marker travels there.
- **Rendering.** Landmarks are a handful of meshes each (there are ten); houses, trees and wall
  details are instanced.
- **Titans** stand still. Wandering titans are a P3 extra if budget allows.

### 4.3 Look (from the moodboard)

The target is the moodboard's painted realism: an anime background painting brought into 3D. Nothing
should read as low-poly or blocky.

1. **Golden hour.** A painted dusk sky: amber at the horizon, through mauve, to indigo overhead, with
   a glow where the sun sits just above the horizon. The same sky is rendered once into a cube map
   (drei `<Environment>`) and lights every material, so shadows take its colour. A warm key light
   sits higher than the painted sun (30°), so the 40 m walls don't shade whole rings. Exponential
   haze in a dusty rose fades distance.
2. **Monumental walls.** Pale dressed stone in big, low-contrast courses with faint rain streaks;
   battered (thicker at the foot), with a cornice below the top, a walkway and a plain parapet, and
   shallow pilasters every 48 m for scale. No merlons: the walls read through size, not ornament.
3. **A town.** Half-timbered plaster houses with dark beams and lit or dark windows, steep gabled
   clay-tile roofs and stone chimneys, in varied plaster and roof tints. Trees are leafy canopies
   (noisy merged spheres, darker underneath) and tall poplars.
4. **Landmarks.** The watchtower is dressed stone on a plinth with a corbel band, crenellations and
   arrow slits. The library and guild hall are a stone ground floor under half-timbered upper
   storeys with a roof terrace. Each has hanging banners and a flag that wave in the wind.
5. **Land and sky.** Meadow with large-scale colour variation and fine texture, rolling hills beyond
   the walls, a mountain range at the rim greying to rock and pale peaks, lit billboard clouds.
6. **Tiny human, huge world.** The character is about 1.7 m tall against 40 m walls and 25 m titans.
7. **The swing** (§5.3): two bright taut cables, the body leaning into the arc, the cape streaming,
   gas puffs at the hips, a chase camera that widens with speed.
8. **Texture budget.** All textures are painted into canvases at load (`src/world/textures.js`);
   none ship as files.

## 5. Interaction

### 5.1 Controls

Movement is guided only. There is no free running, jumping or steering.

| Input | Action |
|---|---|
| Sidebar ("Places") | Every activity, grouped as Start (About Kevin), Experience, Projects and Organizations. Picking one swings there and opens its card. The current or next stop is highlighted (`aria-current="location"`). Folded into a small "Places" tab that opens on hover, or on a tap or Enter, and folds away once you pick |
| A sign over a landmark | Swing there. A sign that would cover the character moves up above their head. Its crest marks the ring, and the sidebar and list headings repeat it |
| Previous / Next (bottom bar), ← / → (or P / N) | Step to the previous or next stop in sidebar order, wrapping. From nowhere, Next is the board and Previous the last landmark. The keys also work with a card open: the card closes and the swing starts |
| Drag (mouse or touch) | Look around |
| L | Open the list view |
| Esc or ✕ | Close the card |

- **The bottom bar** is always shown: Previous and Next with their arrow
  keycaps, with "Skip to list" (L keycap) between them (v16). There is no
  start or pause overlay.
- **During a swing** new picks are ignored until it lands. Picking the place you're already at
  reopens its card.
- The sidebar, bar and buttons sit above the signs (`z-10`), so signs never swallow their clicks.
- The canvas container has `touch-action: none`, and the list is `hidden` in world mode, so nothing
  scrolls behind the world.

### 5.2 Guided travel

Used by the sidebar, signs, Previous/Next and deep links. Pure logic in `src/world/travel.js`.

- **The route rule.** From the character's position (rings by `ringOf`, §4.1):
  1. **Lift.** Rise straight up on the cables, no higher than it takes for the first swing to
     leave without touching anything.
  2. **Climb.** Hop to the nearest waypoint on the climb wall: the current ring's **inner** wall for
     inward and same-ring targets, its **outer** wall for outward targets. From the start field it's
     the outer wall.
  3. **Cross.** Hop over each wall to be crossed, to the waypoint at the same angle on the next wall.
  4. **Go around.** On the innermost wall the route touches, hop along waypoints, up to three (45°)
     per hop, to the waypoint nearest the target's angle. Where a long chord is blocked, take shorter
     ones that keep to the wall. A blocked climb or crossing goes one waypoint (15°) to either side.
  5. **Descend.** Hop to 4–12 m above the target pad, then drop onto it.

  Steps are skipped when they aren't needed. Start ↔ board is one direct hop. Every target can be
  reached from every other in under 10 s (tested for all pairs).
- **Hop duration** 0.4 s plus 0.006 s per metre; drops 0.15 s × √metres (*starting values*).
- **Fades.** With reduced motion, and for `?world#slug` deep links, travel is a jump cut to the
  target instead.
- **Arrival** places the character on the pad, crouches it, and opens the card.

### 5.3 The swing

Each hop is one swing, shaped from how grapple swinging works:
1. **Fire.** Two cables shoot from the hip canisters to either side (±1.4 m) of an anchor, reaching
   it in 0.09 s.
2. **Dip.** The body drops into a pendulum arc under the anchor, leaning toward it, knees up, gas
   streaming from the hips. It is slowest as the cables catch and fastest at the bottom.
3. **Release.** At 72% of the hop the cables let go with a puff of gas.
4. **Flight.** The body rises over the top, pitched forward, arms and legs spread, cape streaming,
   and comes down onto the next point, where the next pair of cables fires, or into a crouch on a
   pad.

- **The path** (`hopPosition`) is a quartic Bézier from `from` to `to`, with control points 12%, 42% and
  80% along: a `leap` that clears the edge he stands on, a dip 2.9 × `sag` below the launch height, and
  a top 2.5 × `rise` above the higher end. Time is eased with t − sin(2πt)/4π. Drops fall under gravity (t²).
- **Shaping** (`swing`, at plan time): the deepest `sag`, from min(14 m, 0.2 × length) down to a flat arc,
  with the smallest `leap` whose path keeps the whole body above `roofAt`; failing all, up and over.
  A test checks every trip against the real models' triangles (`test/fixtures/solid.js`).
- **The anchor** (`anchorFor`) is the layout anchor nearest the swing's pivot (60% along, 8 m plus
  0.1 × length above the higher end) that is ahead of the launch point and no more than 2 m below
  the lower end, within 25 m + 0.6 × length. Otherwise the pivot itself, in open air. A test keeps
  air hooks under 10% of all swings.
- **The camera** chases from 7 m behind and 2.2 m above, easing toward its target. Its FOV widens
  with speed from 68° to at most 80°. The character's facing follows the direction of travel.

### 5.4 Info card

- **A native `<dialog>`** opened with `showModal()`, which makes everything outside it inert (no
  manual `inert`). Focus lands on ✕. Esc (handled in the card's own `onKeyDown`) or ✕ closes it and
  returns focus to the world wrapper: a labelled element ("3D world") with `tabIndex={-1}`, outside
  anything `aria-hidden`. Previous/Next keys close it and swing on.
- **Where it renders.** Portaled to `document.body`, outside the list and any `aria-hidden` subtree.
- **Label.** The dialog has `aria-label={title}` (the board card: "About Kevin"). Entry cards add a
  visually hidden `h2` with the title above `ProjectEntry`'s `h3`. Cards never render ids.
- **Placement.** Slides in from the right at `md` and up; a bottom sheet below `md`.
- **Entry cards** show title, year, meta line, description, tags, links, and the org moments and
  photos, through the same `ProjectEntry` and `Moments` components as the list, without the entry
  number.
- **The board card** renders its own markup from `profile`, `nowTitles(bands)` and `contactLinks`:
  an `h2` with Kevin's name, the bio, the Now line and the contact links (with `rel="noreferrer"`).
  No ids, no `Hero` or `Contact` reuse (those carry the page's `h1` and `#contact`).

### 5.5 List view

The descent through the walls (design: `docs/designs/list-revamp.md`):
- the hero ends with the Roster: every titled entry, one column per wall, each a link to its entry
- below it, one parchment band per wall, outer to centre, each with its crest, an `h2` and a depth
  label ("Outer wall · 1 of 3"); every band after the first opens with a drawn gate
- each entry is a `ListEntry`: a stamp column (number, year, meta) beside the title, description,
  a visible Skills line, moments and links
- at `lg`, a sticky ring plan drawn from `layoutWorld` zooms to the wall holding the entry in view
- the link underline, `Reveal` and grain stay
- `Reveal` gets `motion-reduce:translate-y-0 motion-reduce:transition-none`, so with reduced motion
  it only appears
- the nav bar gets an "Enter the world" button, outside `navLinks`, shown only when WebGL is
  available. It carries the slug of the entry currently in view as the hash, if there is one, so the
  world opens at that landmark

## 6. Content and data

Changes to the current `src/data/site.js`:
- Band `work` "Projects & Research" becomes **`projects` "Projects"**. `experience` and `orgs` keep
  their ids and names; `orgs` keeps `now: false`.
- **Projects order** becomes BruinPlan, Job Agent, ARIA (today: BruinPlan, ARIA, Job Agent).
- **Organizations order** becomes UBS, DSP, GRC, DevX (today: GRC, UBS, DSP, DevX). GRC is already
  present.
- `navLinks`: `#work` becomes `#projects`.

The photo pipeline is unchanged: originals in git-ignored `photos/`, `npm run photos` writes
committed WebPs to `public/assets/orgs/` and sizes to `src/data/photos.json`.

## 7. Views and URLs

### 7.1 Slugs and ids

- **`src/lib/slug.js`:** lowercase the title, replace `&` with `and`, replace every other run of
  non-alphanumerics with `-`, trim dashes. "Global Research & Consulting" →
  `global-research-and-consulting`.
- **A data test** requires every slug to be non-empty, unique, and never equal to a band id,
  `contact`, `start` or `board`.
- **The list view** puts `id={slug}` on each entry's wrapper. Cards never render ids.

### 7.2 Detection

Read once in `App`, in a `useState` initializer (so the first render already shows the right view):
- **WebGL:** `canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true })`, so software
  rendering counts as no WebGL. The probe context is released with `WEBGL_lose_context`.
- **Reduced motion:** `matchMedia("(prefers-reduced-motion: reduce)")`.

### 7.3 What loads

"No WebGL" wins over reduced motion when both apply.

| URL | Capable device | Reduced motion | No WebGL |
|---|---|---|---|
| `/` | World (loading screen first) | World, still | List, at the top |
| `/?list` (wins over `?world`), with or without a hash | List, at the hash if it matches, else the top | The same | The same |
| `/#<band id>` or `/#contact` | List, at that section | The same | The same |
| `/#<slug>` | List, at that entry | The same | The same |
| `/#<unknown>` (including `#start`, `#board`) | List, at the top | The same | The same |
| `/?world` | World | World (an explicit request wins) | List, at the top |
| `/?world#<slug>` | World, faded to that landmark, card open | The same | List, at that entry |
| `/?world#<band id>`, `#contact`, or unknown | World, at the start, no card | The same | List, at that section, or the top |

- **Switching.** "Skip to list" and L write `?list`; "Enter the world" writes `?world`. Both use
  `history.replaceState`, so reloading or sharing keeps the chosen view, and Back leaves the site.
  Switching to the list with a card open adds that card's slug as the hash, so the list scrolls to
  it.
- **Mounting.** Switching to the list unmounts `World`, freeing the GPU and stopping the loop.
  `World` removes its `webglcontextlost` listener on unmount and ignores events after it, because
  R3F's own teardown forces a context loss that must not count as a failure.
- **Focus.** Switching to the list focuses the target entry, or the hero's `h1` (`tabIndex={-1}`).
  Entering the world focuses "Skip to list".
- **Hash input** is only compared against known slugs and band ids. It's never inserted into HTML.
- **The list in world mode** stays in the DOM but is `hidden`.

### 7.4 Failure

`src/components/WorldGate.jsx` (static, in the main bundle) renders "Skip to list" (the first
focusable element), then an error boundary around `<Suspense fallback={<Loading/>}>` and
`lazy(() => import("../world/World"))`. `WorldGate` holds a `ready` state and renders `Loading` as
an overlay (also used as the Suspense fallback) until `World` calls `onReady` on its first rendered
frame. If `onReady` hasn't fired after 15 s, `WorldGate` calls `onFail`.

These routes switch the view to the list, `replaceState` to `?list`, and show one line: "The 3D
world couldn't load, so here's the list."
0. `onReady` doesn't arrive within 15 s.
1. The world chunk fails to download (caught by the boundary).
2. A render error in the world tree (caught by the boundary).
3. `webglcontextlost` on the canvas (`World` calls `onFail`).
4. An exception in the frame loop (`World` wraps it in try/catch and calls `onFail`).

Added in P3: shader compile errors (`renderer.debug.onShaderError`, to be confirmed in r188) and the
performance fallback (§11.2).

## 8. Architecture

### 8.1 Choices

| Area | Choice |
|---|---|
| 3D | `three@^0.188`, `@react-three/fiber@^9` (React 19 requires v9), `@react-three/drei@^10`, all in `dependencies` |
| State | No store library. Per-frame simulation state lives in refs inside `useFrame`. `App` owns the view; `World` owns the open card and reports it up with `onCardChange`, through `WorldGate` to `App` |
| Travel, layout | Hand-written pure modules (no physics engine: movement is scripted, §5.2) |
| Models | Built from three.js primitives with `MeshStandardMaterial` over canvas-painted textures; houses, trees and wall details are instanced. Models render to the collider extents in the layout data, so art can't change where travel goes |
| Markers | drei `<Html>` labels, `aria-hidden` and pointer-only (`tabIndex={-1}`); the sidebar is the keyboard path. Only your ring's and the next ring's markers show |
| Camera | Chase camera (§5.3), drag to look, no roll, FOV at most 80°. Device pixel ratio capped at 2 on desktop, 1.5 in touch mode |
| Loading | `WorldGate` and `Loading` are in the main bundle; everything under `src/world/` is the lazy chunk |
| Routing | No router. `App` reads `?world`, `?list` and the hash (§7) |

### 8.2 Components

| Component | Props | Notes |
|---|---|---|
| `NavBar` | `webgl`, `onEnterWorld(slug \| null)` | "Enter the world" shows only when `webgl` |
| `WorldGate` | `onFail`, `onList(slug \| null)`, `onCardChange(slug \| "board" \| null)`, `target`, `reducedMotion` | Renders "Skip to list", the boundary, the `Loading` overlay until ready, `World`; forwards `onCardChange`; passes the open slug to `onList` |
| `Loading` | none | Parchment screen: "Loading the walls…" |
| `World` | `onFail`, `onList(slug \| null)`, `onReady`, `onCardChange`, `target`, `reducedMotion` | `target` is a slug from `?world#slug`, or null |
| `Card` | `id` (slug or `"board"`), `onClose` | The entry card, or the board card for `"board"` (reads `site.js` directly) |
| `Places` | `world`, `here`, `open`, `onOpen(bool)`, `onPick(id)` | The sidebar (inside `World.jsx`) |
| `Markers` | `markers`, `ring`, `onPick(id)` | Signs; memoised (each `<Html>` is its own React root) |
| `Rig` | `world`, `sim`, `onReady`, `onFail`, `onArrive`, `onRing` | The frame loop: travel, pose, cables, gas, camera |
| `Character` | `parts` | A ref filled with the joints Rig poses (`root`, arms, elbows, legs, knees, `cape`). One vertex-coloured mesh per joint, from `scout.js` |

### 8.3 Module contracts

Pseudo-code; vectors are `[x, y, z]`.

```text
src/world/layout.js
  layoutWorld(bands, seed) → {
    rings:     [{ index, wallRadius, wallHeight, wallThickness }],
    landmarks: [{ slug, ring, model, angle, position, pad, collider, anchorId }],
                                                                pad: { center, halfSize, top }
    board:     { position, pad, collider },
    houses:    [{ position, size, yaw, collider, anchorId }],  yaw: a multiple of 90°
    titans:    [{ position, collider, anchorIds }],
    anchors:   [{ id, position, kind, collider, ring, angle }], collider: index into colliders
                                                                ring/angle: wall anchors only (the waypoints)
    colliders: [ { kind: "box", min, max }
               | { kind: "wall", radius, thickness, height }
               | { kind: "ground", radius } ],
    filler:    [{ kind, position, rotation, scale }],          decoration only: trees, chimneys
    start:     { position, facing },
  }
  Ids: wall-<ring>-<k>, roof-<n>, flag-<slug>, titan-<n>-l | titan-<n>-r;
  pads use the slug or "board".
  ringOf(position) → ring index | "field"

src/world/travel.js
  planTravel(world, fromPosition, targetId) → { hops: [hop] }
    hop: { from, to, drop, duration, sag, rise, anchor }        sag/rise/leap/anchor/clear on swings only
  hopPosition(hop, t) → position                 t from 0 to 1
  clearPath(world, hop) → boolean                the body stays above everything drawn on the way
  anchorFor(world, hop) → position               where the cables hook
  padOf(world, id) → pad | undefined
  stepStop(hereId | null, world, dir) → id       dir ±1, sidebar order, wrapping
  The caller jump-cuts instead (reduced motion, deep links) without calling planTravel.
```

## 9. Files

| Path | Phase | Action |
|---|---|---|
| `package.json`, `package-lock.json` | P1 | Add `three`, `@react-three/fiber`, `@react-three/drei`; add the `size` script |
| `vite.config.js` | P1 | `build.manifest: true` |
| `scripts/bundle-size.mjs` | P1 | New (§11.1) |
| `.github/workflows/test.yml` | P1 | Run `npm run size` after the build |
| `index.html` | P1 | Drop Cinzel from the fonts link |
| `src/App.jsx` | P1 | Detection, view state, URLs (§7), list always in the DOM, `WorldGate` |
| `src/index.css` | P1 | Drop `--font-display`, `.inscription`; fix stale PRD references |
| `src/data/site.js` | P1 | §6 changes |
| `src/lib/slug.js` | P1 | New |
| `src/lib/view.js`, `test/view.test.jsx` | P1 | New: `resolveView` (the §7.3 table as a pure function, tested row by row), `hasWebGL`, `prefersReducedMotion` |
| `src/lib/styles.js`, `src/components/Ground.jsx` | P1 | Stale section references point at the v6 archive; Ground's "P2 adds painted scene planes" note is rewritten (the ground now sits under the list only) |
| `src/components/WorldGate.jsx`, `src/components/Loading.jsx` | P1 | New (static) |
| `src/components/Descent.jsx` | P1 | List walls: one band per ring, slug ids, ring plan at `lg` (§5.5) |
| `src/components/NavBar.jsx` | P1 | `#projects`; "Enter the world" link when WebGL is available |
| `src/components/ProjectEntry.jsx` | P1 | Without `number`: no number span and a single-column grid |
| `src/components/Reveal.jsx` | P1 | `motion-reduce:` variant |
| `src/components/Hero.jsx`, `Contact.jsx`, `Moments.jsx`, `FadingRule.jsx`, `Eyebrow.jsx`, `PlaceholderEntry.jsx`, `src/lib/years.js`, `src/data/photos.json`, `test/photos.test.jsx`, `test/years.test.jsx` | — | Keep |
| `src/world/World.jsx` | P1 | New: canvas, sidebar, bottom bar, keys, markers, the `Rig` frame loop, gas |
| `src/world/layout.js`, `src/world/travel.js` | P1 | New (pure) |
| `src/world/Scene.jsx` | P1, P2 | New: sky, light, land, walls, houses, trees, landmarks, board, titans |
| `src/world/Character.jsx`, `src/world/scout.js`, `src/world/textures.js`, `src/world/palette.js` | P2 | New: the poseable character; its geometry and cloak motion; canvas-painted textures and noise; scene colours |
| `src/world/paint.js`, `src/world/Sky.jsx`, `src/world/Life.jsx`, `src/world/models.js` | P2 | New (v14): the shared cel shader, clock and wind; sky, clouds, birds and light; smoke, windmills, meadow, petals; the model loader |
| `scripts/world-models.py`, `src/world/models/` | P2 | New (v14): the Blender build script and its output |
| `src/world/Card.jsx` | P1 | New: entry and board cards |
| `test/setup.js` | P1 | Modify: add stubs, all inside `if (typeof window !== "undefined")` so node-environment tests don't crash: `matchMedia` returning `matches: false`; `HTMLCanvasElement.prototype.getContext` returning `null`; `HTMLDialogElement.prototype.showModal`/`close` if jsdom lacks them |
| `test/slug.test.jsx`, `test/world-layout.test.jsx`, `test/world-travel.test.jsx`, `test/Card.test.jsx`, `test/bundle-size.test.jsx` | P1 | New. The (node) ones start with `// @vitest-environment node`, as `site-data` does |
| `test/fixtures/bundle/.vite/manifest.json` | P1 | New: a manifest with no World entry |
| `test/App.test.jsx`, `test/Descent.test.jsx`, `test/ProjectEntry.test.jsx`, `test/site-data.test.jsx` | P1 | Modify (§12) |
| `CLAUDE.md`, `TESTING.md` | P1, end | Rewrite for v12: overview, structure, the world, controls, the new test layers |

## 10. Accessibility

- The list view is the accessible version. The canvas and the marker container are `aria-hidden`.
- "Skip to list" is the first focusable element in world mode, including on the loading screen.
- Reduced motion: the world still opens first. Travel is a jump cut, the camera has no
  bob or roll, and all ambient motion (sky, smoke, wind, light) holds still. `Reveal` doesn't move.
- The card is a native modal dialog (§5.4).
- Text on cards and markers uses the existing pairs on parchment: ink 10.2:1, nav 6.8:1,
  label 5.9:1.
- Motion comfort: FOV at most 80°, no camera roll.
- The sidebar is a `nav` of buttons, so every activity is reachable by keyboard without the canvas.

## 11. Performance budgets

**Reference devices:** an M1 MacBook Air and a Pixel 7a (or iPhone 12).

| Item | Budget | Check |
|---|---|---|
| First Contentful Paint (loading screen or list) | Under 1.5 s on a throttled mobile Lighthouse run | Manual, each phase |
| World chunk, gzipped JS | ≤ 350 KB | `npm run size` in CI; the real size is recorded at the end of P1 |
| Main bundle | Contains no three.js | `npm run size` in CI |
| Draw calls | ≤ 150 per frame, including the shadow pass. **Over: 140–290 measured on 2026-12-22 (down from 270–570), to fix in P3** | `renderer.info` overlay in dev |
| Frame rate | 60 fps on the laptop, 30 fps on the phone, device pixel ratio capped at 1.5 in touch mode | Manual, P1 and P3 |
| Triangles | ≈1.4–1.6 M per frame, including the shadow pass. Houses past 120 m use plain versions; off-screen ones are skipped | `renderer.info` |
| Model and cloud files | ≤ 1 MB together (≈855 KB) | Review |
| Textures | One cloud atlas shipped; the rest painted into canvases at load (≤ 512 px each) | Review |

### 11.1 Bundle check

`scripts/bundle-size.mjs` exports `checkBundle(distDir) → { ok, worldBytes, errors }` and runs it as
a CLI (`"size": "node scripts/bundle-size.mjs"`, exiting non-zero when not ok). It reads
`<distDir>/.vite/manifest.json`, counting JS files only:
- **World set:** the entry keyed `src/world/World.jsx`, plus every chunk reachable from it through
  static `imports`, minus every chunk reachable from the main entry (the `isEntry` key) through
  static `imports`. A missing World entry fails the check.
- **Size:** the gzipped total (`node:zlib`) of the World set's files. Over 350 KB fails.
- **No three.js in the main bundle:** any chunk in the main entry's static set whose text contains
  `isWebGLRenderer` fails. This is a heuristic (the property survives minification), not proof.
- `test/bundle-size.test.jsx` covers the one case the real build can't show: a missing World entry
  fails, against `test/fixtures/bundle/`.

### 11.2 Performance fallback (P3)

Built in P3, from the P1 and P2 measurements, likely with drei `<PerformanceMonitor>`. Goal: on
sustained low fps over visible, unpaused frames, on any device, step down quality (shadows, then
decoration that carries no anchors), and as a last resort call `onFail`. P3 picks the mechanism.

## 12. Testing

Tests check what the site promises, not class names (as `TESTING.md` requires). Tests marked (node)
run in the node environment.

| Test | What it checks |
|---|---|
| `test/slug.test.jsx` (node) | The slug rule, including `&` |
| `test/world-layout.test.jsx` (node) | Same seed, same world; one landmark per titled entry, in its band's ring and inside that ring; the start and board outside the outer wall; no two pads overlap; every landmark's flag anchor is above its pad; `ringOf` for the field, each ring and the centre; walls block line of sight below their height and not above |
| `test/world-travel.test.jsx` (node) | From the start, every place is reached in under 10 s, ending on its pad; every place is reached from every other in under 10 s; hops chain; unknown targets give no hops; `hopPosition` starts and ends at the ends, dips before it rises, is fastest at the bottom, and drops straight; **no swing on any route passes through the ground, a wall, a landmark or a roof, and fewer than 10% hook open air**; `stepStop` order, wrap and the null start |
| `test/bundle-size.test.jsx` (node) | A manifest with no World entry fails |
| `test/world-models.test.jsx` (node) | The shipped `town.glb` holds every model the scene places; landmark floors sit at their pads' height; houses and the keep stay on their plots; far houses are under a third of the triangles |
| `test/scout.test.jsx` (node) | Every part of the scout builds; the face is on the front; the soles meet the pad; the cloak keeps its curve at rest and streams at speed |
| `test/Card.test.jsx` | An entry card shows the full content, focuses ✕, closes on Esc and returns focus; the board card shows name, bio, Now line and contact links; neither renders ids |
| `test/App.test.jsx` (modify) | WebGL and reduced motion are mocked through the `test/setup.js` stubs. Every row of the §7.3 table; "Skip to list" is first in world mode (World mocked, `WorldGate` real); a failure shows the notice and writes `?list`; **a deliberate switch to the list shows no notice**; the loading overlay stays until `onReady`; switching focuses the right element; "Enter the world" is hidden without WebGL and carries the in-view slug; nav links resolve (with `#projects`); in list mode slugs and headings are unique; deep links target the right id (`scrollIntoView` mocked) |
| `test/Descent.test.jsx` (was `Walls.test.jsx`) | Band id `projects`; numbering per section; open slots |
| `test/ProjectEntry.test.jsx` (modify) | Plus: without `number`, no number is rendered |
| `test/site-data.test.jsx` (modify) | Plus: slugs non-empty, unique and not colliding; at most 8 titled entries per band; the IP-string scan (§3) |
| `test/photos.test.jsx`, `test/years.test.jsx` | Kept as they are |

Not automated: how the swing looks and feels, drag-to-look, frame rate on the reference devices, the look against the
moodboard, the IP review of models. These are the phase checkpoints.

## 13. Phases

Each phase ends with tests, the build and `npm run size` green, on a branch, reviewed locally by
Kevin before merging.

### 13.1 P1: World and guided travel (budget: 4 sessions)

Built in this order, each step building and reviewable on its own:
1. **List view and view switch:** §6 data changes, slugs, the §7 views and URLs, `WorldGate`, the
   loading screen, a placeholder `World.jsx` (a bare `<Canvas>`, so three is installed and measured),
   the restyled list, the bundle check.
2. **Greybox world with guided travel:** layout, grey walls and boxes, markers, the starting board,
   `planTravel`, cards, marker clicks, deep links, failure
   routes 0–4. **Checkpoint:** the end of step 2 (list plus a guided-travel world) can merge on its
   own.
3. **Guided-only controls** (replaces free swinging, 2026-12-21): the sidebar, the bottom bar with
   Previous/Next and the hint, arrow keys, drag to look. Free-swing physics was built, tried and
   removed (§14).

Last, the `CLAUDE.md` and `TESTING.md` rewrite.

*Done when:* Kevin can reach every card from the sidebar, the signs and Previous/Next.

### 13.2 P2: Look (budget: 3 sessions)

The §4.3 look and the §5.3 swing: painted dusk sky and image lighting, haze, terrain, stone walls,
half-timbered houses, the three landmark models with banners and flags, trees, clouds, standing
titans, the poseable character with cape, cables and gas. **Started 2026-12-21.** Still to do: props
(ProbatAI's scaffolding), a likeness pass on the character [Q1], and the draw-call pass with P3.
Per-entry models only if budget is left (§4.2). *Done when:* Kevin signs off
against the moodboard and §3.

### 13.3 P3: Touch and polish (budget: 2 sessions)

Touch polish, the performance pass to §11 (draw calls first), the performance fallback (§11.2), the
shader-error route, camera pull-in at walls, sound-free juice (speed lines, dust), wandering titans
if budget allows. *Done when:* the budgets are met on the reference
devices and the §10 items are checked by hand (keyboard-only run of the list and a card, VoiceOver
on the list, reduced-motion run).

## 14. Alternatives considered

Library sizes are approximate, from their published bundles.

| Choice | Picked | Rejected, and why |
|---|---|---|
| 3D library | React Three Fiber + drei | **Plain three.js:** works, but the cards, list and world share React components and state; R3F keeps it one tree. **Babylon.js:** heavier (~1 MB) and outside the React model |
| Movement | Guided only: pick a place, the character swings there | **Free swinging** (WASD, hold-to-grapple lines with reel-in, boost, a point-mass physics step, pointer lock): built in P1 step 3 and removed by Kevin's call on 2026-12-21. A visitor should get straight to the activities, and a click-to-start overlay and controls to learn stood in the way. **Rapier** / **cannon-es** were rejected earlier for the same physics (size) |
| Look | Painterly-realistic PBR with code-painted textures | **Toon shading with outlines** (the v11 plan, built first): read as blocky next to the moodboard. **A physical sky model** (drei `<Sky>`): accurate, but blue away from the sun, where the moodboard is golden everywhere. **Downloaded textures, HDRIs or models**: files to ship and license, and outside §2 |
| State | Refs plus React state | **zustand:** small, but a dependency for two pieces of state; per-frame data shouldn't trigger renders anyway |
| Travel routing | A fixed radial route rule | **A graph with search:** the world is concentric and deterministic, so the route is always "up, along, over, down"; a graph adds connectivity that depends on tuning, and a "no path" case |
| Landmark models | Three ring models with signs and props | **Ten bespoke models:** the biggest P2 risk; kept as a stretch goal |
| Performance fallback | drei `<PerformanceMonitor>` | **A hand-written fps monitor:** the same thing, minus the flip-flop handling |
| Markers | drei `<Html>` | **drei `<Text>`** (SDF): fetches a font file at runtime and adds troika to the bundle |
| Routing | `?world`, `?list` and the hash, read in `App` | **A router:** one page and two views don't need one, and static hosting stays simple |
| Loading | Lazy chunk behind a static gate | **A separate page for the world:** splits the shared content and doubles the entry points |
| Models | Our own, scripted in Blender (v14) | **Code-built primitives** (to v13): read as blocky boxes. **Downloaded models:** licensing, and not ours |

## 15. Risks

| Risk | Mitigation |
|---|---|
| Guided travel feels passive | The swing itself carries it (§5.3); Kevin's P2 review |
| Code-built models look cheap | PBR materials, painted textures, sky lighting, haze and scale carry the look; Kevin's P2 review against the moodboard |
| Realistic look is too heavy for phones | Draw calls and shadow-map size are the P3 performance pass; the fallback steps quality down (§11.2) |
| Recruiters bounce off a game | "Skip to list" from the first frame; `?list` and deep links straight to entries |
| World fails to load or crashes | Failure routes switch to the list with a notice and write `?list` (§7.4) |
| Slow software rendering on a desktop | `failIfMajorPerformanceCaveat` sends it to the list; the P3 fallback covers the rest |
| Motion sickness | FOV cap, no roll, fades for reduced motion |
| Phones overheat or stutter | Lazy world, capped DPR, instancing, the P3 fallback (§11.2) |
| Bundle size | Separate chunk; size checked in CI; tree-shaking measured, not assumed |
| Too many entries per ring | Capped at 8 by a data test; layout tested at 8 |
| Content edits break travel tests | Travel tests check properties over every route, not fixed paths; per-feature random streams |
| Malicious or broken deep links | The hash is only matched against known ids, never rendered; external links open with `rel="noreferrer"` |
| IP drift (titans or character resemble the show) | §3 guardrails, the automated string scan, Kevin's P2 review |
| Scope creep | Cards only; three landmark models; per-entry models and wandering titans are stretch goals |

## 16. Open questions

Each has a default the build uses if it isn't answered.
- **Q1** *(Answered 2026-12-22.)* Character likeness: a cartoon Kevin, with short black hair, no
  glasses and a hooded green cloak. A reference photo from Kevin can refine the face and hair.
- **Q2** If P2 has budget left, which entries get their own model first? *Default:* Rove Miles
  (seated titan), then FRC (workshop), then ARIA (observatory).
