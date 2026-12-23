# List view revamp: a field guide to the walls

*   **Author:** Kevin Liu
*   **Status:** Built, revised (see "Revision: painted expedition")
*   **Date:** 2026-12-23
*   **Branch:** `list-revamp` (own worktree and dev server; see Decisions)
*   **Supersedes:** `docs/archive/list-revamp-editorial-minimal.md` (2026-12-22,
    "editorial minimal"). That design restyled the existing page in Schibsted
    Grotesk. Since then the world moved to Grenze Gotisch, Grenze, Alegreya and
    Alegreya Sans, and Kevin asked for a new structure and the world's theme. It was
    never built.
*   **PRD:** `docs/portfolio-revamp-prd.md`. Every "PRD §" below refers to it.

--------------------------------------------------------------------------------

## Revision: bird's-eye expedition (2026-12-23)

Kevin didn't want scrolling to just move down the page, and pointed at
abyme.app, where scrolling falls deeper into one picture. This replaces the
painted landscape, the painted wall crossings, the skills ribbon and the dial's
ring plan:

*   **Map** (`TownMap.jsx`): the walled town seen from above, filling the
    screen behind the page. It's drawn from `layoutWorld`, so houses, woods,
    towers and landmarks stand where they do in 3D. Scene colours only, no text.
*   **Camera** (`useCamera.js`, stops in `route.js`): scroll flies the map from
    stop to stop: the overview (hero), each wall's arrival, each landmark, then
    out again for contact. The zoom eases in log space, so falling inward feels
    even. Each stop's card fades in as the camera arrives and out as it leaves;
    a card taller than the screen pins by its bottom edge. Reduced motion cuts
    between stops and leaves every card shown. The 3D world is unchanged.
*   **Dial:** removed. The map and the cards say where you are.

Later the same day: one scroll moves exactly one stop (CSS scroll snap, each
stop a screen tall); the map is cel-shaded in a cartoon style, our own drawing
and nothing traced (PRD §3); each landmark is an emblem of its world set piece;
cards are liquid glass and skills are chips. Then: Instrument Serif and Inter
replace the Grenze and Alegreya faces in the list and the 3D world, the depth
labels ("Outer wall · 1 of 3") go, and landmark stops zoom in less.

Then: the wall cards go. Each wall's name hangs on parchment banners along it
on the map, the scroll moves from one entry straight to the next, and a flight
that crosses a wall pulls back to show its banners. The h2s stay, for screen
readers.

Kept: the hero banner and route card, every entry in the DOM with its `#slug`
id, one `h1`, an `h2` per wall and an `h3` per entry, text only on parchment
or glass.

### Earlier: painted expedition (2026-12-23)

After the first build, Kevin asked for the depth and motion of the inspiration
sites. He chose the "painted expedition" direction over an editorial poster and a
scrapbook. It keeps everything above (the walls as structure, every entry in the
DOM, the copy unchanged, skills visible) and changes the presentation:

*   **Scene** (`Scene.jsx`, `useParallax.js`): a fixed, painted landscape behind
    the list. Sky, haze, the world's own cloud sprites drifting, mountains, a
    distant ring of walls, meadows. The planes move at different rates with
    scroll, and the light warms towards dusk. Reduced motion makes it a still.
*   **Hero:** a parchment banner on a rod, unrolling, with the name blurring in
    letter by letter, beside "The route" (the Roster). Then a drifting ribbon of
    every skill (`Marquee.jsx`).
*   **Walls:** every wall, the first included, opens with a full-width painted
    wall (`WallCrossing.jsx`). Its gate doors slide open as it comes into view, and
    it rises into place where scroll-driven animation exists. Its board follows.
*   **Dial** (`WallDial.jsx`) replaces the sticky ring plan column: a plate at the
    foot of the screen (md+) with the `RingPlan`, a slider on the wall in view,
    and a parchment readout. The wall comes from the sections and the entry from
    the entries. The entry is shown only when it belongs to that wall.
*   **Nav:** a floating glass pill. The reading line moved to `LINE` (100px)
    below the top, under the nav, where jumped-to entries land. `App.slugInView()`
    reads the same line.
*   Reveals add a blur-to-focus.

Everything is our own drawing in the world's palette (PRD §3). Nothing from the
moodboard is traced.

## Overview

The portfolio has two views of the same content in `src/data/site.js`: the 3D
walled town (the default on capable devices) and the list view (shown through
"Skip to list", `?list`, deep links, reduced motion, missing WebGL, or a failed
world load). This design replaces the list view's **layout and organisation**.
It stays in the world's theme: the same typefaces, the same parchment, ink,
leather and forest palette, the same hazy sky, and the same three walls
(Experience outer, Projects middle, Organizations centre).

**The 3D world does not change.** Nothing under `src/world/`, `WorldGate`, the
loading screen, the info cards or the shared tokens is restyled. The change is
confined to the list's own components.

The copy does not change either. Every title, year, meta line, description,
moment, photo and link comes from `site.js` as it does today. Only where it
appears and how it is presented change.

## The Problem

1.  **The list repeats the old document.** It is a greeting and bio, then three
    stacked parchment panels, then contact. Each panel is a long column of
    entries in the same shape. A recruiter has to scroll the full page to see
    what Kevin has done, and nothing on the first screen summarises it.
2.  **For many visitors the list is the whole site.** Reduced-motion visitors,
    phones without usable WebGL, and anyone who follows a shared `?list` or
    `#slug` link never see the world. Right now they get the plainest version of
    the portfolio, with none of the world's identity except its fonts.
3.  **The layout doesn't use the theme's best idea.** The world's organising idea
    is three concentric walls. The list stacks them as three boxes, so the
    "rings" read as ordinary section headings.

**Chosen direction (D3):** a descent through the walls. A Roster of every entry
sits on the first screen, then one band per wall from outer to centre, beside a
ring plan that zooms inward. See the Technical Plan.

### Constraints the request runs into

*   **"Short" and "creative" pull against each other.** Every creative device (a
    map, a picker, a loader, a marquee) costs the recruiter time before they reach
    a fact. Each one must be skippable or add information, not just decorate.
    Example: a loader like [shanzhy.io](https://shanzhy.io/)'s percentage counter only adds a wait to a
    page that has no assets to load.
*   **Hiding text behind clicks breaks a promise the site makes.** PRD §1.3 says
    every entry's text is in the DOM from first render, and `test/App.test.jsx`
    checks every entry's `h3` and every moment's `h4` in list mode. A picker that
    renders only the selected entry would break that and hide content from search
    and from screen readers. Whatever organisation we pick, every entry stays in
    the document.
*   **"Fit the Attack on Titan theme" has hard limits.** PRD §3 forbids the show's
    names ("Wall Maria/Rose/Sina", "Survey Corps"), its emblems, logo and lettering,
    and tracing the moodboard. The moodboard's ring-of-walls painting is mood
    reference only. Any drawing of the rings is our own geometry, taken from
    `src/world/layout.js`, never traced.
*   **`ProjectEntry` is shared with the world's info cards.** `src/world/Card.jsx`
    renders it. Since the world must not change, the list can't restyle
    `ProjectEntry`. It needs its own presentation components. The two share
    `Moments` and `Icon`. The ~30 lines of link markup are duplicated on purpose
    so `ProjectEntry` stays untouched (D1); see Risks & Mitigations.
*   **Skills are a house-rule question.** `CLAUDE.md` says tags show only on the
    world's boards and the list carries them as screen-reader text. A recruiter
    skimming the list would likely want to see them. Kevin decided to show
    them in the list (D4).
*   **Inspiration that could not be read.** [poulo.site](https://www.poulo.site/) refused automated requests
    (HTTP 429), and the other four came back as text only, without fonts, colours
    or scripts. What this design borrows from them is structure (numbered indexes,
    an archive table, a channel-style picker), not their styling.

## Goals

*   **G1. A recruiter gets the summary from the first screen.** Without scrolling
    in a 1280×720 viewport (a 1280×800 laptop after browser chrome), with up to 4
    entries per wall, the visitor sees Kevin's name, the bio, the "Now" line and an
    index of every entry with its wall, title and years (where it has them).
*   **G2. Any entry is one action away.** From the index, one click or tap (or
    Enter on a keyboard) brings that entry's full text into view, and the URL hash
    becomes its slug, so it can be shared.
*   **G3. Organised by the walls, not by stacked sections.** The three rings are
    the list's visible structure. A visitor can tell which wall an entry belongs
    to, and that the walls nest (outer → centre), without reading a heading.
*   **G4. The world's theme, not a new one.** Only the existing typefaces
    (`font-display`, `font-title`, `font-sans`, `font-label`), the existing colour
    tokens and the existing `.dispatch`, grain and `Crest` marks are used. No new
    fonts, no new colours carrying text. The accent stays links-only (`CLAUDE.md`).
*   **G5. The copy is unchanged.** The list renders every field `site.js` gives
    today (title, year, meta, description paragraphs, moments with captions, embeds
    and photos, `href`/`links`), with no edits to the copy.
*   **G6. Everything stays in the DOM, and every current behaviour still works.**
    These must keep working: `?list`, `?world`, `#experience`, `#projects`,
    `#orgs`, `#contact` and `#<slug>` deep links; focus landing on the target or the
    `h1`; "Enter the world" carrying the slug in view; the failure notice; and one
    `h1`, an `h2` per wall and an `h3` per entry. `test/App.test.jsx`,
    `test/Card.test.jsx`, `test/view.test.jsx` and the world tests pass without
    changes to what they assert. `test/Walls.test.jsx` moves to
    `test/Descent.test.jsx` with its numbering, placeholder and slug cases
    unchanged.
*   **G7. Motion helps or stays out of the way.** Any animation (index hover
    previews, the ring drawing, reveals) is CSS or `IntersectionObserver` with no new
    dependency. It is switched off under `prefers-reduced-motion`, and nothing
    waits on it before content shows.
*   **G8. Works on a phone.** At 375px every entry is reachable and readable, and no
    content is "desktop only" ([kierawang.com](https://kierawang.com/)'s "best viewed on desktop" is the
    pattern to avoid).
*   **G9. Adding an entry is still only a `site.js` edit.** A new entry shows in the
    index, its wall and its dossier with no layout work.

## Non-Goals

*   Any change to the 3D world: `src/world/**`, `WorldGate`, `Loading`, the info
    cards, the shared tokens in `@theme`, `.glass`, `.sky` or `ProjectEntry`.
*   New copy, rewritten descriptions, new entries, or new photos.
*   A loading screen, percentage counter or intro animation for the list.
*   Pages per entry, a router, or filters/search beyond what the wall structure
    gives.
*   New fonts, icon sets or animation libraries.
*   Anything from the show or traced from the moodboard (PRD §3).
*   A dark mode.

## Decisions

*   **D1. The world is untouched.** The list gets its own presentation
    components. `ProjectEntry` and `Card.jsx` stay as they are.
*   **D2. Separate worktree and dev server** (carried from the earlier design). The
    `list-revamp` branch is built in its own git worktree with its own dev server,
    and the `revamp/3d-p1` checkout and its server are never touched.
    The branch starts from `bc920c9`, the last commit on `revamp/3d-p1`. This design
    doc and the archived one aren't committed there, so Step 0 copies them into the
    worktree as its first commit.
*   **D3. Organisation: a descent through the walls** (Kevin, 2026-12-23,
    chosen over a ring plan with a roster, and over a sticky index with
    write-ups). A short index first, then one band per wall from outer to centre,
    beside a ring plan that zooms inward as you scroll. Why: it keeps the walls as
    the visible structure (G3), and the Roster covers fast scanning (G1).
*   **D4. Skills are visible in the list** (Kevin, 2026-12-23). Each entry shows its
    `tags` as a small "Skills" line. The world's boards are unchanged.
    `CLAUDE.md`'s skills rule is updated to say the list shows them too.

## Open Questions

*   None open.

## Critical User Journeys (CUJs)

### CUJ 1: Recruiter skims without playing

*   **Given**: A recruiter opens a shared `/?list` link on a laptop.
*   **When**: The page loads.
*   **Then**: The first screen shows Kevin's name, the bio, the Now line and an
    index of every entry grouped by wall. They can read each entry's title, wall
    and years (where it has them) without scrolling.

### CUJ 2: Open one entry from the index

*   **Given**: The recruiter is on the list.
*   **When**: They click "BruinPlan" in the index.
*   **Then**: BruinPlan's full entry (meta, description paragraphs, moments with
    screenshots, link) comes into view, the hash becomes `#bruinplan`, and
    keyboard focus moves to the entry.

### CUJ 3: Deep link from the world

*   **Given**: A visitor in the world has DSP's card open.
*   **When**: They press "Skip to list".
*   **Then**: The list opens on Delta Sigma Pi's entry with focus on it, in the same
    fonts and palette as the card they left.

### CUJ 4: Phone with reduced motion

*   **Given**: A visitor on a 375px phone with `prefers-reduced-motion: reduce`.
*   **When**: They open `/`.
*   **Then**: The list opens. Nothing animates, the index stacks into one column,
    and every entry can be reached by scrolling or by tapping it in the index.

### CUJ 5: Back into the world

*   **Given**: A visitor on the list with an entry in view.
*   **When**: They press "Enter the world".
*   **Then**: The world opens at that entry's landmark, as it does today.

## Technical Plan (Architecture)

### What stays the same

Routing, view switching and data stay as they are: `App` still reads `?list`,
`?world` and the hash through `src/lib/view.js`, keeps the list in the DOM in
world mode, lands focus on the target or the `h1`, and finds the entry in view
for "Enter the world" through `[data-slug]`. `Ground` (the fixed sky layer
behind the list, plus the grain), `NavBar`, `Reveal`, `Moments`, `Icon`, `Crest`,
`.dispatch` and every `@theme` token stay as they are. `ProjectEntry` stays as
it is and is used only by the world's cards.

### Page structure

```text
App
└── Ground                     sky + grain (unchanged)
    ├── NavBar                 unchanged
    ├── main
    │   ├── Hero               name · bio · Now line · Roster   ← first screen (G1)
    │   │   └── Roster         three columns, one per wall: crest, wall name,
    │   │                      then each entry: number · title · years → #slug
    │   └── Descent            lg: two columns
    │       ├── RingPlan       sticky, aria-hidden SVG: 3 nested rings, zooms
    │       │                  to the wall in view, marks the entry in view
    │       └── WallBand ×3    <section id=band.id> .dispatch, outer → centre
    │           ├── header     Crest · h2 band name · "Outer wall · 1 of 3"
    │           └── ListEntry  per entry: id=slug, data-slug, tabIndex −1
    └── Contact                restyled to sit at the end of the descent
```

### The first screen: Hero + Roster

*   **Hero** keeps its content and markup (the eyebrow with the location, the `h1`
    with the greeting and the name in `font-display`, the bio, `profile.now`). Its
    spacing is tightened (`pt-12 pb-10`), so the Roster fits in a 1280×720 viewport
    under the bio. If it doesn't fit, apply in order: (1) the name drops to 72px;
    (2) Roster titles truncate to one line (`truncate`, full text still in the DOM);
    (3) the eyebrow moves inline with the greeting. With more than 4 entries per
    wall, G1 is no longer promised.
*   **Roster (new, `src/components/Roster.jsx`)** is the short index. It's a `<nav
    aria-label="All entries">` with three columns at `md`+ and stacked below `md`.
    Each column has the wall's `Crest` and its name as a `font-label` caption (not
    a heading, so the `h2`s stay one per wall in the descent), then one link per
    titled entry. Each link shows the number (`font-label`, `text-label`), the
    title (`font-title`, 19px, `text-ink`, underlined) and the years (`font-label`).
    It links to `#<slug>`. Numbers restart in each wall, as in the descent.
    Placeholder `{}` entries (an open slot, shown as "Coming soon" in the descent)
    keep their number but are skipped in the Roster.
*   Clicking a Roster link uses the browser's own hash jump. A small handler then
    moves focus to the target (`focus({ preventScroll: true })`), so keyboard users
    land on the entry (CUJ 2). The hash becomes the slug, and an `App` reload on
    that hash already lands there.

### The descent: WallBand and ListEntry

*   **Descent (new, `src/components/Descent.jsx`)** replaces `Walls.jsx`. At `lg`+
    it's a two-column grid, `[240px_minmax(0,1fr)]`, inside a 1120px-wide column:
    the `RingPlan` in a `sticky top-8` cell, and the three bands in the other.
    Below `lg` the plan is hidden and the bands are full width.
*   **WallBand** (inline in `Descent`) is a `<section id={band.id}>` styled
    `.dispatch` on parchment, like today's panels. Its header has the `Crest`, an
    `h2` with `band.name` in `font-display` at 40px, and a depth label in
    `font-label`: "Outer wall · 1 of 3", "Middle wall · 2 of 3", "Inner wall ·
    3 of 3". The depth label comes from position, with three fixed words for three
    rings (PRD §1.4 caps it at three). "Wall" is a common noun, and no show names
    are used.
*   **Between bands, a gate.** The top of each band after the first, inside its
    parchment, is a crenellated wall-top drawn by us: an inline SVG `mask` on a 12px strip in
    `bg-ink`. Under it is a single `font-label` line: "Through the gate" with that
    wall's crest. It's decorative (`aria-hidden`), and it's what makes the
    stack read as passing inward through walls rather than as three boxes.
*   **ListEntry (new, `src/components/ListEntry.jsx`)** is the list's own entry
    dossier, a two-column grid at `md`+:
    *   **Left (160px):** the number in `font-display` at 44px, `text-ink`, then the
        year and the meta in `font-label` `text-label`, stacked. This is the "stamp"
        of a field report.
    *   **Right:** the title, an `h3` in `font-title` at 32–40px (linked with `Icon name="out"`
        when `href` is set, the same link rules as today), the description in
        `font-sans` 17px with `whitespace-pre-line` for paragraphs, the **Skills
        line** (D4) as a `<p>` reading "Skills" in `text-label` followed by the
        tags joined " · " in `text-nav`, then `<Moments>` and the `links` rows.
    *   Below `md` it stacks: number and year on one line, then the rest.
    *   Rows are separated by `FadingRule`, which is kept.
    *   The wrapper keeps `id={slug}`, `data-slug`, `tabIndex={-1}` and `Reveal`, as
        `Walls` does today, so deep links, focus landing and `slugInView` work
        unchanged.
*   **Placeholders** (`{}` entries) still render `PlaceholderEntry`.

### RingPlan: the zooming plan of the walls

*   **What it draws** (`src/components/RingPlan.jsx`): an `aria-hidden` SVG with
    three concentric circles whose radii are in the world's proportions. They're
    imported from `WALL.radii` in `src/world/layout.js`, a pure module with no
    three.js, so it can join the main bundle. The bundle check guards only three.js
    and the world chunk's size. Each entry is a small dot at its landmark's real
    position, taken from `layoutWorld(bands).landmarks` in the same module (top-down
    `x, z`), computed once on first render.
*   **What it shows:**
    *   The wall in view is drawn in `stroke-ink` at 2px, and the others in
        `stroke-divider`.
    *   The entry in view has its dot filled `fill-ink`, with its number beside it.
        The others are `fill-label`.
    *   The drawing is scaled by a CSS `transform` on its `<g>` so the wall in view
        is drawn at 92% of the outer wall's radius: `zoom(i) = 0.92 × WALL.radii[0] /
        WALL.radii[i]` (about 0.92, 1.50 and 3.42 for today's radii of 260, 160 and
        70). It's a 600ms `ease-out` transition. Rings carry
        `vector-effect: non-scaling-stroke`, dot radius and label size are divided
        by the zoom so they stay the same size on screen, and the SVG viewport clips
        anything outside the box. CSS can't transition `viewBox`, which is why the
        transform is used.
    *   Under the drawing, a `font-label` caption names the wall and entry in view
        ("Projects · 02 Job Agent"), as a visual echo of the world's signs.
*   **How it knows what's in view.** A new hook, `src/lib/useInView.js`, takes a
    list of element ids and returns the one crossing the top edge of the viewport,
    the same line `App.slugInView()` uses, so the plan and "Enter the world" always
    agree on the entry in view. It keeps the last id that intersected, so gaps and
    headers don't clear it. `Descent` calls it once, with the slugs. The wall in view
    is the wall that holds that entry. Without `IntersectionObserver` it returns the
    first id, so the plan shows the outer wall.
*   **Reduced motion.** The global rule in `index.css` already cuts transitions to
    0.01ms, so the zoom becomes a cut. Nothing else in the descent animates
    except `Reveal`, which is unchanged.
*   **Why not CSS scroll-driven animations:** `animation-timeline` support is
    still uneven across browsers, and the plan only needs three discrete states.

### Contact

`Contact` keeps `id="contact"`, the links and the link rules. It becomes the end
of the descent: a `.dispatch` panel, a `font-display` "Say
hi" at 32px (in place of the 12px label), and the links at 19px. It isn't an `h2`,
so the "one `h2` per wall" check in `test/App.test.jsx` keeps its meaning. Its
`lg:-ml-23` hang goes, because the new entries have no hanging number column.

### Motion and interaction (G7)

*   **Kept:** `Reveal` on each entry and on `Contact`, and the hover gesture on links
    (colour, underline thickness, ↗ nudge).
*   **New:**
    *   the RingPlan zoom
    *   the dot and caption change as entries pass
*   **Not used** (borrowed ideas rejected): a percentage loader, marquees, custom
    cursors, letter animation on the name. They delay or distract from the facts
    (Non-Goals).

## Risks & Mitigations

*   **The page is long.** → The Roster sits on the first screen (G1), with the
    fallback order in "The first screen". Checked by eye in Verification.
*   **Two entry components.** `ListEntry` and `ProjectEntry` both render
    `href`/`links`, about 30 lines of duplicated link markup. → The duplication is
    deliberate, so `ProjectEntry` stays untouched (D1), and a comment in each file
    points to the other.
*   **`useInView` edge states** (an empty capture band, two entries in it at once).
    → It keeps the last id and breaks ties by document order, and both cases are
    tested.
*   **`WALL.radii` or the landmark layout changes in the world.** → The zoom and the
    dot positions are derived from `src/world/layout.js`, so the plan follows the
    world without edits.
*   **Security:** none. It's a static, client-only page with no new inputs, and the
    hash is only compared against known ids (PRD §7.3).
*   **Scale:** the Roster and the bands grow with `site.js`. The PRD caps each ring at
    8 entries (`test/site-data.test.jsx`). G1 is promised up to 4 per wall.

## Alternatives Considered

### Organisation

#### Alternative A: Ring plan + roster

*   **Pros**: The walls are the structure from the first screen. A drawn plan of the
    rings with numbered landmark dots sits beside one roster table of all ten
    entries, and hovering a row lights its dot.
*   **Cons**: The same index is shown twice (plan and table). On a phone the plan
    shrinks to decoration.
*   **Reason for Rejection**: The index is shown twice (plan and table), and on
    phones the plan is decoration (G8). The descent shows the index once (the
    Roster) and keeps the walls as structure (G3). Decided by Kevin, 2026-12-23.

#### Alternative B: Sticky index + write-ups (kierawang.com's split)

*   **Pros**: The fastest to scan and navigate. A fixed numbered index on the left,
    every write-up scrolling on the right.
*   **Cons**: The walls become plain groups in a list, the least themed option. A
    ten-item index with group headers barely fits on short laptop screens.
*   **Reason for Rejection**: It satisfies G1 and G2, but it reduces the walls to
    group labels, which fails G3, the theme requirement. The descent keeps B's
    speed for recruiters by putting the Roster on the first screen. Decided by
    Kevin, 2026-12-23.

#### Alternative C: One chronological timeline (an expedition log)

*   **Pros**: Recruiters read timelines quickly.
*   **Cons**: The four organizations have no years, so they can't be placed on it,
    and ProbatAI is a future date. It also makes the walls secondary, which breaks
    G3.
*   **Reason for Rejection**: Not offered. It fails G3 and the organizations'
    missing years.

#### Alternative D: A picker that shows one entry at a time (nahiyan.codes' channels)

*   **Pros**: Compact and playful.
*   **Cons**: Rendering only the selected entry takes the other entries' text out of
    the DOM. That breaks PRD §1.3, `test/App.test.jsx`, search and screen readers
    (G6).
*   **Reason for Rejection**: Not offered. It conflicts with G6.

### Skills

#### Alternative E: Keep skills screen-reader only

*   **Pros**: The house rule stands, and the list is shorter.
*   **Cons**: A recruiter who never enters the world never sees Kevin's stack.
*   **Reason for Rejection**: A recruiter who never enters the world, the list's
    main visitor, never sees the stack. Decided by Kevin, 2026-12-23 (D4).

### Mechanisms inside the descent

#### Alternative F: CSS scroll-driven animation for the ring zoom

*   **Pros**: No JavaScript, and the zoom tracks the scroll continuously.
*   **Cons**: `animation-timeline` support is still uneven across browsers, and it
    would need a separate reduced-motion gate (PRD §10). The plan only needs three
    states.
*   **Reason for Rejection**: Three discrete states don't need continuous
    scroll-linking, and `animation-timeline` needs its own reduced-motion handling.
    One `IntersectionObserver` hook and a CSS transition are used instead.

#### Alternative G: Restyle `ProjectEntry` and share it with the world's cards

*   **Pros**: One entry component, so no duplicated link markup.
*   **Cons**: Every world card would change. That breaks D1 ("the world is
    untouched").
*   **Reason for Rejection**: It changes every world card, which breaks D1.
    `ListEntry` is separate, and the duplication is accepted.

#### Alternative H: Evenly spaced ring dots

*   **Pros**: Needs no landmark data.
*   **Cons**: The plan wouldn't match the world. The real positions come from
    `layoutWorld` in the same pure module the plan already imports, at no extra
    cost.
*   **Reason for Rejection**: There is no saving, only a mismatch. The real landmark
    positions are used (Stage 5 review, 2026-12-23).

#### Alternative I: Borrowed effects (percentage loader, marquee, custom cursor, animated name)

*   **Pros**: These are the inspiration sites' most noticeable motion.
*   **Cons**: Each one delays or distracts from the facts, and a loader only adds a
    wait to a page with nothing to load.
*   **Reason for Rejection**: Each one delays the facts (Problem 1). A loader adds a
    wait to a page with nothing to load (Non-Goals).

--------------------------------------------------------------------------------

## Detailed Implementation

`MAIN/` means the existing checkout at
`/Users/raink/Documents/GitHub/personal portfolio` on `revamp/3d-p1`. It is
never edited, and its dev server is never stopped or restarted (D2). Every other
path is relative to the new worktree.

### Step 0: Worktree

1.  `git -C "MAIN" worktree add ../personal-portfolio-list-revamp -b list-revamp bc920c9`.
    `bc920c9` was the tip of `revamp/3d-p1` when this was written. This writes only
    a branch ref and a worktree entry inside `MAIN/.git`.
2.  In the worktree: `npm ci`, then `npm test`, `npm run build` and `npm run size`.
    All three must pass before any edit.
3.  Copy `MAIN/docs/designs/list-revamp.md` (this document) and
    `MAIN/docs/archive/list-revamp-editorial-minimal.md` into the same paths in the
    worktree, and commit them first: "docs: list view descent design". At
    `bc920c9`, `docs/designs/list-revamp.md` is tracked and holds the old design, so
    this commit overwrites it and adds the archived copy. Don't discard the staged
    rename in `MAIN/` before the branch holds both files. The review reports in
    `MAIN/` stay there.
4.  Dev server: `npm run dev -- --port 5174 --strictPort`. `MAIN/` keeps 5173.
5.  Photo originals (`photos/`) aren't needed: the WebPs and `photos.json` are
    committed.

### Order of work

Each phase ends with `npm test` passing.

1.  `styles.js` (`WIDE`), and `useInView` with its test.
2.  `ListEntry` and `RingPlan` with their tests.
3.  `Descent`, the `App` swap, deleting `Walls.jsx`, and renaming the test.
4.  `NavBar`, `Hero`, and `Roster` with its test.
5.  `Contact`, and deleting `PANEL`.
6.  `CLAUDE.md`, `TESTING.md` and the PRD.

### Files

| File | Change | Why |
|---|---|---|
| `src/lib/useInView.js` | **Create.** `useInView(ids)` returns the id of the element crossing the top edge of the viewport: one `IntersectionObserver` with `rootMargin: "0px 0px -100% 0px"`, the same line `App.slugInView()` uses. It keeps a `Set` of the ids now intersecting, updated from each callback. While the set isn't empty, the active id is the first id in `ids` order that's in it. When the set is empty, the previous id stays. `ids` must be a stable array (a module-scope constant, as `App.jsx` does for `slugs`), and the effect is keyed on `ids.join()`. Without `IntersectionObserver`, or before anything intersects, it returns `ids[0]`. Ids with no element are skipped. It disconnects on unmount | Feeds RingPlan the entry in view, on the same line as "Enter the world" |
| `src/components/RingPlan.jsx` | **Create.** Prop: `active` (a slug). It imports `bands` from `../data/site` and `WALL`, `layoutWorld` from `../world/layout.js`, and computes the landmarks once, on first render (a module-level cache). The active band is the band holding the active slug. An `aria-hidden` `<svg viewBox="-270 -270 540 540">` with a `<g>` styled `transform: scale(${zoomFor(i)})`, `transform-origin: 0 0` (the rings' centre in user space) and `transition: transform 600ms ease-out`. `zoomFor(i) = 0.92 * WALL.radii[0] / WALL.radii[i]`. Inside: one `<circle r={WALL.radii[i]}>` per band, `vector-effect="non-scaling-stroke"`, `stroke-ink` 2px when active and `stroke-divider` 1px otherwise. One dot per landmark at `position[0], position[2]`, radius `4 / zoom`, `fill-ink` when active and `fill-label` otherwise. Each dot has `data-dot={slug}`, and the active ring and dot have `data-active`. Dots never carry `id` or `data-slug`, which `slugInView()` and App.test's one-element-per-slug check would pick up. Below the SVG, a `font-label text-sm text-ink` caption: "{band.name} · {number} {title}". Exports `zoomFor` | The zooming plan (D3) |
| `src/components/Roster.jsx` | **Create.** It imports `bands` from `../data/site`. `<nav aria-label="All entries" className="mt-10 grid gap-8 md:grid-cols-3">`. One column per band: a caption row (`Crest ring={i}` plus `band.name` in `font-label text-sm text-label`), then an `<ol>` of titled entries. Each `<li>` holds an `<a href={`#${slug}`}>` with the number (`font-label text-label`, by position, so it matches the descent), the title (`font-title text-[19px] text-ink`, with the `UNDERLINE` span), and the year (`font-label text-label`) when the entry has one. The `onClick` calls `document.getElementById(slug)?.focus({ preventScroll: true })` synchronously, without `preventDefault`, so the default hash navigation still scrolls | The first-screen index (G1, G2) |
| `src/components/ListEntry.jsx` | **Create.** Same props as `ProjectEntry`. At `md`+, a `md:grid-cols-[160px_minmax(0,1fr)] md:gap-10` grid with `py-9`. The stamp column holds the number (`font-display text-[44px] text-ink`), then the year and meta (`font-label text-sm text-label`). The dossier holds the `h3` title (`font-title`, `clamp(32px,8vw,40px)`), the description, the Skills line, `Moments`, and the `links` rows. Below `md` it stacks, with the number and year on one line. The `href` title link and the `links` rows copy `ProjectEntry`'s markup and link rules. Skills: `tags?.length > 0 && <p className="mt-5 font-label text-sm"><span className="text-label">Skills</span> <span className="text-nav">{tags.join(" · ")}</span></p>`. Reuses `Moments`, `Icon` and `UNDERLINE`. The header comment points to `ProjectEntry` ("keep link rules in step") | The list's dossier (D1, D4, G5) |
| `src/components/ProjectEntry.jsx` | Add one comment line: "The list renders entries with ListEntry; keep link rules in step." No code change | Points to the duplicated link markup (D1) |
| `src/components/Descent.jsx` | **Create**, replacing `Walls.jsx`. `SLUGS` is a module-scope constant. A wrapper `mx-auto mt-16 max-w-[1120px] px-3 md:px-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10`. The left cell is `hidden lg:block`, holding `<div className="sticky top-8"><RingPlan active={useInView(SLUGS)} /></div>`. The right cell is `flex flex-col gap-16`, with one `<section id={band.id} className="dispatch scroll-mt-8 rounded-md bg-bg px-6 py-2 md:px-12">` per band. Each section has a `Gate` as its first child (every band after the first), then a header with `Crest`, the `h2` (`font-display text-[40px] font-medium`) and the depth label (`DEPTH = ["Outer wall", "Middle wall", "Inner wall"]` plus ` · {i + 1} of {bands.length}`), then the entries. Each entry keeps the current `Walls` wrapper (`Reveal`, `FadingRule` between rows, `id`, `data-slug`, `tabIndex`, `scroll-mt-8`, without `lg:-ml-23`) around `ListEntry` or `PlaceholderEntry`. `Gate({ ring })` (inline, `aria-hidden`, `data-gate`) is a 12px `bg-ink` strip with an SVG `mask-image` of square merlons (8px tooth, 8px gap), then a `font-label text-sm text-label` line: "Through the gate" with `Crest ring={ring}` | The descent (D3) |
| `src/components/Walls.jsx` | **Delete** | Replaced by `Descent` |
| `src/components/NavBar.jsx` | Swap `PANEL` for `WIDE`. Nothing else changes | It joins the hero as one panel, so the two keep one width |
| `src/components/Hero.jsx` | Keep the markup. Change the spacing to `pt-12 pb-10 md:pt-16 md:pb-12` and the bio's top margin to `mt-6`. Render `<Roster />` after the Now line. Swap `PANEL` for `WIDE`, so the three roster columns fit | G1 |
| `src/components/Contact.jsx` | Swap `PANEL` for `WIDE`. It already uses `Reveal`, and it gets no gate. "Say hi" becomes `<p className="m-0 font-display text-[32px] font-medium">`. Set the link text to `text-[19px]`. Remove the grid and the `lg:-ml-23` hang. `id="contact"` and the link attributes are unchanged | End of the descent |
| `src/App.jsx` | Import and render `Descent` in place of `Walls`. Nothing else changes | Wiring |
| `src/lib/styles.js` | Add `WIDE = "mx-auto w-full max-w-[1120px] rounded-md bg-bg px-6 md:px-12"`. Delete `PANEL` and its comment: NavBar, Hero and Contact all move to `WIDE`, and the bands set their own classes | One width for the nav, hero, descent and contact |
| `test/Walls.test.jsx` → `test/Descent.test.jsx` | Rename, and render `Descent`. Keep the existing cases (an anchored section and an `h2` per band, numbering by position, an id per slug, placeholders). In the fixture, give "First" `tags: ["X", "Y"]`. Add: (a) the depth labels read "Outer wall · 1 of 3" … "Inner wall · 3 of 3"; (b) "First" shows "Skills" and "X · Y" as visible text, and "Second" shows no Skills line; (c) `[data-gate]` counts `bands.length - 1`, each `aria-hidden` | Both sides of the new conditionals |
| `test/Roster.test.jsx` | **Create.** It mocks `../src/data/site` with the same fixture. One link per titled entry, each `href` is `#<slug>`, the numbers match the descent's, placeholders are skipped, and a year shows only when the entry has one. Clicking a link focuses a `<div id=… tabIndex={-1}>` target rendered beside the Roster | G1, G2 |
| `test/RingPlan.test.jsx` | **Create.** It mocks `../src/data/site` with the same fixture. One circle per band. With `active="second"`, the Projects circle and the `second` dot carry `data-active`, and the caption reads "Projects · 02 Second". With each band's first entry active in turn, the `<g>`'s `transform` reads `scale(${zoomFor(i)})`. No dot carries `id` or `data-slug` | The zoom wiring and the slug-hook guard |
| `test/useInView.test.jsx` | **Create.** Without `IntersectionObserver`, it returns the first id. With a stub observer that reports the second id intersecting, it returns that id. When the observer then reports it leaving, it keeps that id. When two ids intersect at once, it returns the first in `ids` order. It disconnects on unmount | Both paths of each branch |
| Every other test | **No change.** They must pass unedited (G6) | Behaviour preserved |
| `CLAUDE.md` | Update: Project Structure (`Descent`, `Roster`, `RingPlan`, `ListEntry`, `useInView`, with `Walls` gone); line 17 (840px panels become the 1120px `WIDE` column); line 25 (`styles.js` holds `WIDE`, `UNDERLINE` and `KEYCAP`); line 49 (drop the 112px/92px hang rationale); lines 50 and 56 (list numbers are `font-display` `text-ink`, and "Say hi" is `font-display`); the Skills rule (the list shows skills visibly, and the world's boards are unchanged); Scroll Reveal ("Used by `Descent`"); Layout Notes and Breakpoints (describe the descent, the Roster and the `lg` ring plan, and drop the `lg:-ml-23` text) | Keeps the house rules true |
| `TESTING.md` | `test/Walls.test.jsx` → `test/Descent.test.jsx` in the integration example | Stale path |
| `docs/portfolio-revamp-prd.md` | Rewrite §5.5 (list view) to describe the descent and point to `docs/designs/list-revamp.md`. Replace `Walls.jsx` and `test/Walls.test.jsx` in §9 and §12 with `Descent`. Add the next version line (v21, or v22 if the PRD drift fix lands first) to Status and history | The spec of record |
| `docs/designs/list-revamp.md`, `docs/archive/list-revamp-editorial-minimal.md` | Arrive with Step 0.3 | The design of record |

### Verification

1.  `npm test`, `npm run build` and `npm run size` pass in the worktree. `size`
    checks that the main bundle has no three.js and that the world chunk is under
    350 KB gzipped (`scripts/bundle-size.mjs`).
2.  By eye on `localhost:5174`:
    *   **1280×720 viewport:** the name, bio, Now line and the full Roster are all
        visible without scrolling (G1). The RingPlan zooms as the first entry of
        each wall reaches the top of the screen, stays centred on the rings, and its
        dot follows the entry at the top.
    *   **375px width:** no horizontal scroll, no clipped or overlapping text, the
        Roster stacks, and the RingPlan is hidden (G8).
    *   **Reduced motion** (DevTools emulation): the zoom cuts instead of animating,
        through the global rule in `index.css`.
    *   **`?list#delta-sigma-pi`:** the page scrolls to DSP.
    *   **From the world, DSP's card → "Skip to list":** the list opens on DSP with
        focus on it (CUJ 3).
    *   **"Enter the world" with Job Agent at the top of the screen:** the world
        opens at Job Agent's landmark.
    *   **`?world`:** the world, its cards and its loading screen show no visible
        difference from `MAIN/`'s server at 5173 (D1).
3.  Keyboard: Tab goes nav → Roster links → the links inside entries → contact.
    Enter on a Roster link moves focus to its entry.
4.  Kevin reviews on 5174. Nothing is pushed or merged in this work.
