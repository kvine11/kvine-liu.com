# List view revamp: editorial minimal

*   **Author:** Kevin Liu
*   **Status:** Proposed
*   **Date:** 2026-12-22
*   **Branch:** `list-revamp`

--------------------------------------------------------------------------------

## Overview

The portfolio has two views of the same content: the 3D world (the default on
capable devices) and the list view (the fallback, and the page recruiters land on
through "Skip to list", `?list` and deep links). This design restyles the list view
only. It moves it to an editorial-minimal layout taken from the type and structure
of inspiration image 1 in `docs/portfolio inspo/`, and brings its colours and
section framing in line with the world as it looks today (v13).

Nothing about content, routing or the world changes. `src/data/site.js` stays the
only source of copy. The three sections stay Experience, Projects, Organizations,
then Contact, in the same order as the world's three rings.

## The Problem

The list view and the world have drifted apart, and the list has no identity of its
own.

1.  **The colours are out of date.** The list's background (`.sky` in
    `src/index.css`) is the old dusk gradient: indigo, mauve, amber, meadow. In v13
    the world became a blue late-afternoon sky that pales to cream (`#2763a0` to
    `#f2dfbd` in `src/world/Scene.jsx`). A visitor who presses "Skip to list" leaves a
    blue world and lands on a purple-orange page. It reads as a different site.
    `src/world/palette.js` still lists the dusk colours and says they match the list,
    which is no longer true.
2.  **The list is a leftover.** The PRD (§5.5) says the list is the P1 page "restyled
    to sit beside the world". In practice it is the old text document moved onto
    parchment panels floating on a gradient. Every heading is the same 24px sans, the
    hero is a short greeting, and nothing tells you the three sections are the
    world's three rings.
3.  **For many visitors the list is the whole site.** Visitors with reduced motion,
    without usable WebGL, or who follow a shared `?list` or `#slug` link never see
    the world. For them the list is the portfolio. It has to stand on its own.

**Proposed solution:** an editorial-minimal list view. A large display name, two-tone
section headings ("Selected / work" style), numbered entries divided by thin rules,
one warm accent taken from the world's roof colour, and a calm cream ground that
matches the pale band of the world's sky. Everything else in image 1 is left out.

### What the request gets wrong, or leaves unsaid

*   **The inspiration is not minimalist.** Image 1 is a busy layout: a cutout
    portrait, a circular badge, skill bars, testimonials, a QR code, uppercase
    tracked labels. "Editorial minimal" here means taking only its type scale,
    its two-tone headings, its numbered rows and its rules. If we copy more than
    that, the page stops being minimal.
*   **"Match the interactive version" conflicts with "minimal".** The world is
    colourful, painted and full of detail. A minimal page cannot copy that look. The
    list can only share the world's **palette, section order and vocabulary**
    (parchment panels, mono labels, underlined links, ring names). This design
    treats "match" as those shared parts, not a copy of the scene.
*   **Image 1's project grid needs thumbnails we don't have.** Its "Selected projects"
    row is four screenshots. Only the org entries have photos (`public/assets/orgs/`).
    Experience and Projects entries have none. A thumbnail grid would need new
    images for every entry, and that is a content task, not a layout one. This design
    keeps the work as text rows.
*   **`ProjectEntry` is shared with the world's info cards.** `src/world/Card.jsx`
    renders the same component. Restyling an entry in the list also restyles every
    card in the world, unless the change is scoped. See Open Questions.
*   **Image 1 uses uppercase and a condensed display face.** The house rules
    (`CLAUDE.md`) say sentence case everywhere, never uppercase small labels, weights
    no heavier than 500, and fonts limited to Schibsted Grotesk and JetBrains Mono
    (Cinzel is no longer loaded in `index.html`). An editorial look needs either a
    new display face or the existing grotesk at a very large size. That is a
    Technical Plan decision.

## Goals

*   **G1. The list and the world share one palette.** The list background, accent
    and text colours come from the world's v13 colours. No dusk gradient colours
    remain in `index.css` or `palette.js` unless the world still uses them.
*   **G2. An editorial-minimal hero.** Kevin's name is the largest thing on the page,
    with the bio and the derived "Now" line below it, laid out after image 1's left
    column (eyebrow, very large name, accent subtitle, short paragraph). No portrait
    and no badge.
*   **G3. Two-tone section headings that name the rings.** Each of the three sections
    gets a heading in image 1's two-line form: one quiet line and one accent line.
    The heading says the section is one of the world's three walls, in plain words,
    without proper nouns from the show (PRD §3).
*   **G4. Numbered rows with thin rules.** Entries keep their position-based numbers
    (01, 02, ...), set larger and in the accent colour as in image 1. Rows are divided by
    hairline rules. Titles, years, meta, descriptions, tags, links and moments still
    render from `site.js` exactly as they do now.
*   **G5. Every current behaviour still works.** `?list`, `?world`, `#<section>`,
    `#<slug>`, "Enter the world" with the slug in view, "Skip to list" focus landing,
    the failure notice, `Reveal`, the photo grid, and the hanging number column at `lg`.
    The existing tests in `test/App.test.jsx`, `test/Walls.test.jsx`,
    `test/ProjectEntry.test.jsx` and `test/Card.test.jsx` pass without edits to what
    they assert.
*   **G6. Accessibility holds.** All text meets WCAG AA contrast on its background (the
    accent `#9a4a32` on parchment `#ffebd0` is about 7.5:1, so it can carry text).
    Links stay underlined. Focus rings, heading order (one `h1`, `h2` per section,
    `h3` per entry) and reduced motion behave as today.
*   **G7. Adding an entry is still only a `site.js` edit.** No per-entry styling, no
    new data fields required.

## Non-Goals

*   Any change to the 3D world, its sidebar, signs, loading screen or travel. (Whether
    the info cards change is an open question, see below.)
*   Image 1's portrait cutout, circular "open for projects" badge, skill bars, icon
    feature list, testimonials, QR code, signature, vertical side labels and
    "view all" arrows.
*   Project thumbnails or any new imagery.
*   Images 2 and 3: the character portrait, stickers, tape, handwriting fonts and
    coloured tag blocks.
*   New content, new sections, or changes to entry copy or tags.
*   A dark mode or theme switch (removed in P1 and staying removed).
*   A router, per-entry pages, or splitting the list by category.
*   Updating the PRD beyond the list-view section (§5.5) and the stale `CLAUDE.md`
    description of the list.

## Decisions

*   **D1 (was Q1). One entry style everywhere.** `ProjectEntry` itself is restyled,
    so the world's info cards change with the list. Cards cap their own type sizes
    for their 560px width.
*   **D2 (was Q2). No new font.** Schibsted Grotesk at a much larger size carries the
    editorial look. The type rules in `CLAUDE.md` stay (two faces, 400–500).
*   **D3 (was Q3). Flat parchment.** Full-bleed parchment with grain. No floating
    panels, no sky behind the list.
*   **D4. Separate worktree and dev server.** Work on `list-revamp` happens in its
    own git worktree, so the checkout and dev server running `revamp/3d-p1` are never
    touched. (Kevin, 2026-12-22: "don't make changes on the same server".)

*   **D5 (was Q4). The branch starts from a copy.** `list-revamp` branches from
    `d0c7db9`, and its first commit is a copy of `revamp/3d-p1`'s uncommitted
    working state (Detailed Implementation, Step 0). `revamp/3d-p1` stays
    uncommitted and untouched.

## Open Questions

*   None open.

## Critical User Journeys (CUJs)

### CUJ 1: Recruiter skips the world

*   **Given**: A visitor on a desktop with WebGL, in the world, with no card open.
*   **When**: They press "Skip to list" (or L).
*   **Then**: The list opens at the top with focus on the `h1`. The page uses the
    same cream and blue-sky palette as the world they just left, the name is the
    largest element, and the three sections are listed in ring order.

### CUJ 2: Shared deep link to one entry

*   **Given**: A visitor opens `/?list#bruinplan` on a phone.
*   **When**: The page loads.
*   **Then**: The list scrolls to BruinPlan, whose row shows its number, title, year,
    meta, description and tags in the new style. The section heading above it shows
    which wall it belongs to.

### CUJ 3: Reduced-motion visitor

*   **Given**: A visitor with `prefers-reduced-motion: reduce` opens `/`.
*   **When**: The list opens first, as today.
*   **Then**: The editorial layout renders with no lift animation, and every entry is
    visible without waiting on JS.

### CUJ 4: Back into the world

*   **Given**: A visitor on the list, scrolled to the Organizations section.
*   **When**: They press "Enter the world".
*   **Then**: The world opens at the entry nearest the top of the viewport, as today.

## Technical Plan (Architecture)

### What stays the same

The component tree, the data and the routing do not change. `App` still renders
`Ground > NavBar, main (Hero, Walls), Contact`, keeps the list in the DOM in world
mode, and reads `?list`, `?world` and the hash through `src/lib/view.js`. Every id
(`#experience`, `#projects`, `#orgs`, `#contact`, `#<slug>`), the `data-slug`
attributes, the `h1` focus target, `Reveal` and the photo pipeline stay as they
are. This is a restyle, plus one small data addition (the ring label, below).

```text
App
└── Ground            full-bleed parchment + grain   (sky layer removed)
    ├── NavBar        full-width top bar, no panel
    ├── main
    │   ├── Hero      eyebrow · greeting · very large name · bio · Now line
    │   └── Walls     per band: section header (ring label + h2) → hairline → rows
    │                    └── ProjectEntry   accent number · title/year · meta ·
    │                                       description · tags · moments · links
    └── Contact       hairline · "Say hi" · larger links

world/Card.jsx ──► ProjectEntry (same new style, no number, card-sized type)
```

### Page frame

*   **Ground** drops the fixed `.sky` layer and keeps the grain. The page is one
    full-bleed parchment surface (`bg-bg`), and the panel gutters go away.
*   **One content column replaces `PANEL`.** It's centred, about 1040px wide,
    with `px-6 md:px-12`. Image 1 is wider than today's 840px panel. The extra width
    goes to the section header's right column, while entry text keeps its 520px
    measure. The `lg` hanging number column keeps its current numbers (44px column
    plus 48px gap, `lg:-ml-23`) inside a wider left padding, so titles still line up
    with the hero text.
*   `PANEL` in `src/lib/styles.js` is renamed to `COLUMN` (no background, no
    radius). `UNDERLINE` stays.

### Colour

*   **One accent: terracotta `#9a4a32`.** This is the world's roof tile colour, the
    `--color-roof` token today, and the closest the palette has to image 1's
    accent. Its contrast is 7.5:1 on parchment, so it can carry text. The
    `--color-accent` token changes value from forest `#283f23` to `#9a4a32`. Every
    `text-accent` and `decoration-accent` then follows: link underlines, hovers,
    the ↗ arrows, the world sidebar's hover, and card links. A single token change
    keeps both views on one accent. Forest stays in the 3D scene only (the cape,
    banners), which uses `palette.js`, not the token.
*   Links stay underlined. Underline and hover are now the same colour family as
    the numbers. That's acceptable because the underline, not the colour, marks a
    link.
*   **The sky tokens follow v13.** The `--color-dusk/mauve/amber/meadow` values
    and the `.sky` gradient (still used by `WorldGate`'s loading screen) are
    repainted to the world's v13 sky (`#2763a0` → `#6faad3` → `#f2dfbd`). That way
    the loading screen no longer shows the old dusk either. The unused dusk entries
    in `palette.js` (`zenith`, `mauve`, `amber`, `fog`, `mountains`) are deleted,
    and its comment is corrected. This one change to the world (a CSS gradient
    behind the loading screen) is the exception to the "no world changes"
    non-goal.

### Type scale (Schibsted Grotesk only, 400)

| Element | Today | New |
|---|---|---|
| Hero name | clamp(46px, 9vw, 72px) | clamp(56px, 13vw, 136px), leading 0.9, tracking -0.05em |
| Section quiet line (ring label) | — | clamp(28px, 5vw, 48px), `text-nav` |
| Section h2 (band name) | 24px `text-ink` | clamp(28px, 5vw, 48px), `text-accent` |
| Entry number | 12px mono `text-label` | 28–32px sans, `text-accent`, tabular-nums, on the title's baseline |
| Entry title | clamp(26px, 7vw, 32px) | unchanged |
| Card title (no number) | same as entry | capped at 28px so it fits the 560px card |
| Labels (year, meta, eyebrow, Now) | 12px mono | unchanged |

Sentence case throughout. No uppercase, no letter-spaced labels, nothing heavier
than 500.

### Section header (two-tone, image 1's "Selected / projects")

*   Each band gets a two-line header: a quiet line naming its ring, then the
    accent `h2` with the band name.
    *   Experience: "The outer wall" / **Experience**
    *   Projects: "The middle wall" / **Projects**
    *   Organizations: "The inner wall" / **Organizations**
*   The quiet line is a `<p>` before the `h2`, **not inside it**. That keeps every
    `h2`'s accessible name exactly the band name, which `test/Walls.test.jsx` and
    `test/App.test.jsx` assert. "Wall" as a common noun is allowed by PRD §3; the
    names "Wall Maria/Rose/Sina" are not, and the `site-data` guard still runs.
*   **Data:** each band in `site.js` gains `ring: "The outer wall"` (etc.). It's a
    band field, not an entry field, so G7 holds. It's optional: a band without
    `ring` renders the `h2` alone.
*   **Right column at `md` and up:** a mono label with the entry count, derived
    ("3 entries"), aligned to the header's baseline. It stands in for image 1's
    blurb without adding copy. Below `md` it stacks under the header.
*   A full-width hairline (`border-divider`) closes the header.

### Entry row (`ProjectEntry`, shared with cards)

*   **Number:** sans, 28–32px, `text-accent`, sitting on the title's baseline in
    the existing 44px column, so the `pt-2.5` nudge goes. Cards pass no number,
    as today.
*   **Rules between rows:** straight hairlines (`border-divider`) instead of the
    fading gradient, as image 1 has. `FadingRule` is deleted (only `Walls` uses it),
    and the "rules fade" rule in `CLAUDE.md` is replaced.
*   **Tags:** the filled chips become plain mono text in `text-label`, spaced
    apart with no separator character, still a `<ul>` of `<li>`s. Chips are image 1's busiest small element, and
    dropping the fill is the minimal reading. The list markup doesn't change, so
    the tests that count tags keep passing.
*   Year, meta, description, moments, photo grid and the per-season links rows
    are unchanged.

### Hero

Image 1's left column, without portrait, badge or signature:
eyebrow (location, with its short rule) → greeting "Hi, I'm" in `text-nav` → the
name at display size → bio (max 600px) → the Now line, where "Now" is `text-accent`
and the titles are `text-ink`. A full-width hairline closes the hero. `h1` keeps
greeting and name as one heading, with `tabIndex={-1}`.

### Nav and contact

*   **NavBar:** a full-width row at the top of the column. "Kevin Liu" sits at the
    left as a 13px `text-ink` home link to `#` (the `h1`), and the section links plus
    "Enter the world" sit at the right. Same `ITEM` styling and tap-target insets.
    No panel and no background.
*   **Contact:** a hairline, then the same two-tone header pattern: quiet "Say hi"
    and accent links set at 20px, still underlined. This replaces the 12px "Say hi"
    label in the number column. `#contact` stays on the footer.

### Responsive behaviour

*   Below `md`: one column. The section header's count stacks under the `h2`, the
    hero name clamps to 56px, and the number sits above the title, as today.
*   `md`+: the 44px number column appears.
*   `lg`+: the number column hangs into the left padding.

### Risks in this plan

*   **The accent change reaches the world's UI.** The sidebar hover, sign hover
    and card links turn terracotta. That follows from D1 and the single-accent
    choice. Keeping forest for links would mean two accents on a minimal page.
*   **A 136px name and long names.** "Kevin Liu" fits at 320px wide at 56px. A
    longer `profile.name` would wrap, which is acceptable at 0.9 leading.
*   **`World.jsx` uses `font-display`,** which no longer maps to a loaded font
    (Cinzel was removed). This predates the redesign and is out of scope. It's
    noted here so nobody mistakes it for this change.

## Alternatives Considered

These are the options put to Kevin on 2026-12-22 and not chosen, plus two that the
Technical Plan rules out.

### Direction

#### Alternative A: Character-led (inspiration image 2)

*   **Pros**: The world's scout as the hero image ties the list to the world more
    visibly than anything else could.
*   **Cons**: It needs a rendered or drawn portrait of the scout, which is a new asset
    (the 3D model renders only inside the lazy world chunk). A large character image
    isn't minimal.
*   **Reason for Rejection**: Rejected by author: the editorial-minimal direction
    was chosen instead.

#### Alternative B: Quiet text-first (keep today's layout, fix the palette only)

*   **Pros**: The smallest diff. It fixes the dusk/blue mismatch on its own.
*   **Cons**: The list stays the leftover P1 document with no identity, which is the
    second half of the problem.
*   **Reason for Rejection**: Rejected by author: it doesn't change how the list
    looks.

#### Alternative C: Image 1 type plus image 2's character

*   **Pros**: Editorial structure plus a visible link to the world.
*   **Cons**: Everything Alternative A costs, on top of the editorial work.
*   **Reason for Rejection**: Rejected by author.

#### Alternative D: Playful notebook (inspiration image 3)

*   **Pros**: Memorable.
*   **Cons**: Stickers, tape, handwriting and coloured blocks are the opposite of
    minimal, and handwriting fonts would add files and break the type rules.
*   **Reason for Rejection**: Not offered as a direction. It contradicts the
    "minimalist" brief.

### Scope of the entry style

#### Alternative E: Restyle the list only, from its wrappers

*   **Pros**: The world's cards don't change.
*   **Cons**: Most of the change lives inside `ProjectEntry` (the number, the rules,
    the tags), so the wrappers would have to override its classes, which breaks
    when it changes. The list and the cards would also disagree on how an entry
    looks.
*   **Reason for Rejection**: Rejected by author: one style everywhere (D1).

#### Alternative F: A `variant` prop on `ProjectEntry`

*   **Pros**: The world's cards don't change, and there's still only one component.
*   **Cons**: Two looks to keep in sync and test. Every new field gets styled twice.
*   **Reason for Rejection**: Rejected by author: one style everywhere (D1).

### Typeface

#### Alternative G: One serif display face (for example Instrument Serif)

*   **Pros**: The closest to image 1's serif and sans pairing.
*   **Cons**: About 20–40KB more font to download, a fourth type role, and card
    titles would change face inside the world.
*   **Reason for Rejection**: Rejected by author: Schibsted Grotesk at a larger size
    (D2).

#### Alternative H: One condensed grotesk (for example Anton) for the name

*   **Pros**: The strongest editorial signal.
*   **Cons**: These faces are set uppercase and heavy, which conflicts with the
    sentence-case and 500-weight rules. It's the least minimal option.
*   **Reason for Rejection**: Rejected by author (D2).

### Background

#### Alternative I: A band of the world's blue sky behind the hero only

*   **Pros**: The first screen visibly echoes the world.
*   **Cons**: Text on the sky needs contrast checks, and on short phone screens the
    band pushes the name down.
*   **Reason for Rejection**: Rejected by author: flat parchment (D3).

#### Alternative J: Keep the floating panels and recolour the gradient to blue

*   **Pros**: The smallest diff and the strongest colour match.
*   **Cons**: Boxed panels on a colourful ground aren't editorial-minimal.
*   **Reason for Rejection**: Rejected by author: flat parchment (D3).

### Ruled out by the Technical Plan

#### Alternative K: Two accents (forest for links, terracotta for numbers and headings)

*   **Pros**: The world's sidebar and card hovers stay green, as they are today.
*   **Cons**: Two accent colours on a page whose brief is minimal. Image 1 uses one.
*   **Reason for Rejection**: Rejected by author when approving the Technical Plan
    (one accent, `--color-accent` becomes `#9a4a32`).

#### Alternative L: Image 1's thumbnail grid for projects

*   **Pros**: The most recognisable part of image 1.
*   **Cons**: Experience and Projects have no images. It would need a screenshot for
    every entry, which is a content task, and an entry without one would leave a gap.
*   **Reason for Rejection**: Rejected by author (non-goal: no new imagery).

--------------------------------------------------------------------------------

## Detailed Implementation

Paths in the steps below are relative to the new worktree, unless they start with
`MAIN/`, which means the existing checkout at
`/Users/raink/Documents/GitHub/personal portfolio` (`revamp/3d-p1`). `MAIN/` is
**read from and never written to**, and its dev server is never stopped or
restarted (D4).

### Step 0: Worktree and first commit (Q4 decided: option C, copy)

1.  Create the worktree and branch from the shared commit. `main` and
    `revamp/3d-p1` both point at `d0c7db9`:
    `git -C MAIN worktree add "../personal-portfolio-list-revamp" -b list-revamp d0c7db9`.
    This writes only to `MAIN/.git` (a new worktree entry and branch ref). It
    doesn't touch `MAIN/`'s working files, index or server.
2.  Copy the uncommitted state of `MAIN/` into the worktree:
    *   Tracked changes, including the staged deletions and the
        `Projects → Walls` renames: run `git -C MAIN diff HEAD --binary` and
        apply the result in the worktree with `git apply`.
    *   Untracked files: copy every path from
        `git -C MAIN ls-files --others --exclude-standard`, **except**
        `docs/portfolio inspo/` (see below). This design doc,
        `docs/designs/list-revamp.md`, is copied with the rest of `docs/`.
    *   Ignored paths (`node_modules`, `photos/`, `docs/moodboard/`, `dist`) are
        not copied. Run `npm install` in the worktree.
3.  **`docs/portfolio inspo/` is not git-ignored today.** It holds other people's
    published designs, and one of them shows a real person's photo. It must never
    be committed. Add `docs/portfolio inspo/` to `.gitignore` in the worktree.
    `MAIN/.gitignore` gets the same line when the branches meet.
4.  Run `npm test` and `npm run build` in the worktree. Both must pass before any
    change is made, which proves the copy is complete.
5.  Commit: "copy revamp/3d-p1 working state as the list-revamp base". The known
    cost of option C: later edits in `MAIN/` have to be copied over by hand, and
    that commit duplicates `revamp/3d-p1`'s eventual commit.
6.  Run the worktree's own dev server: `npm run dev -- --port 5174 --strictPort`.
    `MAIN/` keeps port 5173.

### Step 1 onward: files changed, created or deleted

| File | Change | Why |
|---|---|---|
| `.gitignore` | Add `docs/portfolio inspo/` | Keep the third-party inspiration images out of git (Step 0.3) |
| `src/index.css` | `--color-accent` becomes `#9a4a32`, with its comment rewritten (one accent, AA on parchment at 7.5:1, still underlined). The `--color-dusk/mauve/amber/meadow` tokens are renamed to `--color-sky-top/sky-mid/sky-low` and given the v13 values `#2763a0`, `#6faad3`, `#f2dfbd`. The `.sky` gradient is rebuilt from them (three stops). The `--color-roof` comment no longer says "never carries text" (it's now the accent's value; keep the token, the scene no longer reads it). The grain stays | G1 and the single accent. `.sky` is still the loading screen's background, used by `WorldGate` |
| `src/world/palette.js` | Delete every key with no `PALETTE.<key>` reference. Today only `parchment`, `skin`, `titanSkin` and `banners` are read, so that check runs again at implementation time. Rewrite the header comment: it no longer claims to match the list's tokens. Remove the unused `PALETTE` import from `World.jsx` if nothing in it reads `PALETTE` | The file says it matches the list, which is no longer true. Dead keys hide what the scene really uses |
| `src/world/World.jsx` | Only the unused import above, if confirmed. No visual change | Cleanup only |
| `src/lib/styles.js` | `PANEL` becomes `COLUMN`: `mx-auto w-full max-w-[1040px] px-6 md:px-12 lg:pl-28`, with no background, no radius and no right-padding override. Update the comment (the hang is still 92px into the 112px left padding). `UNDERLINE` unchanged | One content column on flat parchment (D3) |
| `src/components/Ground.jsx` | Remove the `.sky` layer and the `px-3 py-6 md:px-6` gutter wrapper. Keep the grain layer and `relative isolate`. Rewrite the comment | D3: no sky behind the list |
| `src/components/NavBar.jsx` | Use `COLUMN`, drop `rounded-b-none`, and lay out with `justify-between`: a "Kevin Liu" link on the left (`href="#"`, `ITEM` style, `text-ink`), and the existing `navLinks` plus "Enter the world" on the right, unchanged | Image 1's top bar. Behaviour unchanged |
| `src/components/Hero.jsx` | Use `COLUMN`, drop the panel classes, and keep `pt-20 pb-16 md:pt-28 md:pb-24`. Name: `text-[clamp(56px,13vw,136px)] leading-[0.9] tracking-[-0.05em]`. The "Now" span becomes `text-accent`. Add a closing `border-b border-divider` | G2 |
| `src/components/Walls.jsx` | Each `<section>` uses `COLUMN` and `scroll-mt-8 pt-16`. Header block: if `band.ring` exists, a `<p>` before the `h2` at the quiet-line size in `text-nav`; then the `h2` at the same size in `text-accent`; then, at `md`+, in a right-aligned flex slot, a mono `text-label` count `"{n} entries"` / `"1 entry"`, where `n` counts entries with a `title`; then a `border-b border-divider` hairline. Between rows, `border-t border-divider` on every row after the first, in place of `<FadingRule />`. Ids, `data-slug`, `tabIndex`, `Reveal` and the `lg:-ml-23` hang are unchanged | G3, G4 |
| `src/components/FadingRule.jsx` | **Delete** | Straight hairlines replace it. `Walls` was its only user |
| `src/components/ProjectEntry.jsx` | Number: `text-[clamp(26px,7vw,32px)]` sans `text-accent tabular-nums leading-none`, with the `pt-2.5` nudge removed and the grid set to `items-baseline`. Title: unchanged when `number` is set. Without `number` (a card), cap it at `text-[clamp(24px,6vw,28px)]`. Tags: keep the `<ul>`/`<li>`, drop the chip classes, set them as `font-mono text-xs text-label`, spaced with `gap-x-4` and no separator character. Screen readers read CSS-generated separators aloud, and spacing is enough. Everything else is unchanged | G4, D1 (cards follow) |
| `src/components/Contact.jsx` | Use `COLUMN`, drop `mt-16 pt-24` panel spacing for `mt-24 pt-16 border-t border-divider`. Replace the 12px "Say hi" label with a `<p>` in the quiet-line size and `text-nav`. Links at `text-[20px]`, keeping `UNDERLINE`, `rel`, `target` and the tap-target inset. The grid and the `lg:-ml-23` hang go: the header now lines up with the section headers | The Technical Plan's contact pattern |
| `src/data/site.js` | Add `ring: "The outer wall"`, `"The middle wall"` and `"The inner wall"` to `experience`, `projects` and `orgs`. Add one line to the bands comment: `ring` is the optional quiet line above the band's heading | G3 |
| `src/world/Card.jsx` | **No change.** It renders `ProjectEntry` without `number`, so it gets the capped title and the new tags. Listed so the reviewer checks a card by eye | D1 |
| `src/components/WorldGate.jsx`, `src/App.jsx`, `src/lib/view.js`, `src/components/Reveal.jsx`, `src/components/Moments.jsx`, `src/components/Eyebrow.jsx`, `src/components/PlaceholderEntry.jsx` | **No change** | Behaviour is preserved (G5). `PlaceholderEntry` inherits the new number style if it shares the markup. Check by eye |
| `test/Walls.test.jsx` | Add fixtures: a `ring` on `experience` and none on `orgs`. New cases: (a) the ring line renders and the `h2`'s accessible name is still exactly the band name; (b) a band without `ring` renders no ring line; (c) the count reads "1 entry" for one titled entry and "2 entries" for the projects fixture (the `{}` placeholder isn't counted). Existing cases unchanged | CLAUDE.md: test both sides of every conditional, and test what the page promises |
| `test/ProjectEntry.test.jsx` | One new case: tags still render as one `listitem` each, with their text exactly the tag | Guards the tag change |
| `test/site-data.test.jsx` | One new case: every band's `ring`, if present, passes the existing §3 proper-noun guard. The guard already scans `src/`, so this is a check that it reaches `site.js`, not new logic. Skip it if the guard is shown to cover `site.js` already | §3 guardrail |
| `test/App.test.jsx`, `test/Card.test.jsx`, `test/view.test.jsx` | **No change expected.** They must pass unedited | G5 is checked by tests that don't change |
| `CLAUDE.md` | Rewrite the out-of-date P1 wording in Project Overview, Design System and Layout Notes to match: flat parchment, `COLUMN`, a single terracotta accent, sky tokens only for the loading screen, straight hairlines (remove "Rules fade"), plain mono tags (remove "outlined chips"), two-tone section headers with `ring`, and the nav name link. Remove the Cinzel and plaque references | Keeps the house rules true. Other sessions read this file |
| `docs/portfolio-revamp-prd.md` | Rewrite §5.5 (list view) to describe the editorial-minimal list and point to `docs/designs/list-revamp.md`. Add a v14 line to "Status and history" | The PRD is the spec of record |
| `docs/designs/list-revamp.md` | This document. It was written into `MAIN/docs/designs/` and arrives with the Step 0 copy | The design of record |

### Verification

1.  `npm test` and `npm run build` pass in the worktree. `test/bundle-size.test.jsx`
    passes (no new font or dependency).
2.  By eye on `localhost:5174`, at 375px, 768px and 1280px wide:
    *   the hero name is the largest element and fits at 375px
    *   the numbers line up on the title baseline
    *   titles line up with the hero text at `lg`
    *   no sky appears anywhere on the list
    *   one world card (`?world#bruinplan`) shows the capped title and plain tags
    *   the loading screen is blue, not dusk
3.  Contrast spot-check in DevTools: accent on parchment, label on parchment,
    nav on parchment. All AA.
4.  Keyboard: Tab through nav → sections → contact. "Skip to list" lands on the
    `h1`.
5.  Kevin reviews on `localhost:5174` before anything is pushed. `list-revamp` is
    not merged into `revamp/3d-p1` or `main` in this work.
