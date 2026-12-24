# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Kevin Liu's personal portfolio — a single-page site built with **React and Tailwind CSS**. It is a static front end: no backend, no API, no data fetching.

**The current direction is "The Walls"** (December 2026), specified in `docs/portfolio-revamp-prd.md`. Read that PRD before any design change. It replaces the minimal text-only direction entirely: the site becomes a painted world inspired by a walled-city anime setting, with three stone walls that each hold one section and a small original soldier who swings between them. The PRD's §3 IP guardrails are non-negotiable: nothing from the show (characters, emblems, logo, frames, in-world names) and nothing from `docs/moodboard/` is ever shipped or traced.

It's delivered in three phases (PRD §11). **P1 (content baseline) is built**: the three walls, the Organizations section with photos, the new palette, Cinzel inscriptions, underlined links, and the theme switch removed. The walls are flat `stone` and the page is plain parchment until P2 paints the scene. P2 (painted scene) and P3 (motion: parallax, dusk, the swinging soldier) are not built yet.

## Project Structure

- `index.html` — the Vite entry shell only: `<div id="root">`, the Google Fonts link (Instrument Serif, Inter), and the two favicon links. Don't add page markup here. The old inline theme script is gone with the switch.
- `src/main.jsx` — mounts `<App />`.
- `src/App.jsx` — page composition inside `Ground`: NavBar (a floating glass pill), `<main>` (Hero, Descent). Contact is a glass card inside the hero. The map fills the screen behind everything.
- `src/index.css` — Tailwind import, the `@theme` tokens, the `.inscription` text-shadow and the `.ground-grain` layer.
- `src/components/`:
  - `Ground` — the stacking context: fixed `aria-hidden` layers at `z-0` (today only the grain), content at `z-10`. P2 adds the scene planes here; P3 adds the soldier.
  - `TownMap` — the list's bird's-eye map (fixed, `aria-hidden`): the walled town from above, drawn from `layoutWorld` (fields, woods, houses, the three walls, an emblem per landmark from `Landmarks.jsx`). `useCamera` (`src/lib/`) flies over it with scroll, stop to stop (`STOPS` in `src/lib/route.js`: overview, each landmark), and fades each stop's card in and out; with reduced motion it cuts between stops and every card stays shown.
  - `Descent` — the list's expedition, outer wall to centre: one stop per entry, a glass card beside its landmark. A wall has no stop of its own: its name hangs on parchment banners along it on the map (`Banners` in `TownMap`), and its `<h2>` is screen-reader only. It renders `TownMap`. Design: `docs/designs/list-revamp.md`.
  - `ListEntry` — one entry in the list: a stamp line (number, year, meta) above the title, description, visible skills, moments and links. The world's cards use `ProjectEntry`; the two copy the same link rules.
  - `Roster` — every entry on the first screen, one column per wall, each a link to its entry.
  - `ProjectEntry` — one entry: number, title + year, meta, description, tags, moments, links. Everything after the title is optional.
  - `Moments` — an entry's moments: an `<h4>` each, optional caption (which makes it a full-width section of the project's story), optional embedded slide deck, optional photos or clips. Both views render it.
  - `Showcase` — BruinPlan and Job Agent as mini models of themselves (`model: "graph"` or `"board"` in `site.js`): the entry's four moments are tabs in the drawing (linked course tiles, or board columns a posting slides across), and picking one plays its animation once and shows its text and media. The first moment is the overview, so there's no `description`. Both views render it in place of `Moments`.
  - `NavBar`, `Hero`, `Contact`, `PlaceholderEntry`, `Eyebrow`, `FadingRule`.
  - `ScoutMark` — the way home, in both views: the scout drawn small (hair, the forest cloak, the "K" badge). It leads the list's nav (a link to `#top`) and starts the world's bottom bar (it swings you to the notice board, About Kevin). That one bar holds every world control: home and the music switch, then the route between Previous and Next. The route is one dot per stop, a gap between walls; yours is filled, a dot names itself on hover or focus, and a click swings you there. Nothing opens over the scene. On phones the home button hides, since the first dot is home. The bar ends with "Quick view" (its L keycap beside it; "Quick" on phones), which opens the list; the list's nav has "Enter the world" with its E keycap, and E goes back. WorldGate's "Skip to list" is a skip link, which shows while the world loads and then only on keyboard focus. Cards are all 520px wide at `md` and up, as tall as their content, stopping above the bar. Our own character; nothing from the show.
- `src/lib/styles.js` — the class strings several components share: `WIDE` (the list's parchment column), `UNDERLINE` (the link underline) and `KEYCAP`.
- `src/data/site.js` — **all page copy and links.** Editing the site's content means editing this file, not the components.
- `src/data/photos.json` — **generated** by `npm run photos`: each photo key's upright `{ width, height }`. Committed; never edit by hand.
- `scripts/photos.mjs` — the photo pipeline (see "Photos").
- `public/assets/orgs/` — **generated** WebPs, committed. `public/favicon.svg` and `public/apple-touch-icon.png` — the "K" monogram tab icon, dark tile in all cases (a tab sits in the browser's chrome, not the site's). Re-render the PNG from the SVG (`qlmanage -t -s 180`) if the mark changes.
- `photos/` — the photo **originals**. Git-ignored, never served. Kevin keeps a backup outside the repo.
- `docs/portfolio-revamp-prd.md` — the PRD. `docs/moodboard/` — mood reference images, git-ignored, never shipped.

## Commands

- `npm run dev` — Vite dev server with hot reload.
- `npm run build` — static production build into `dist/`.
- `npm run preview` — serve the built output.
- `npm test` — run the Vitest suite once (see "Testing").
- `npm run photos` — turn `photos/` originals into `public/assets/orgs/<key>-{800,1600}.webp` and update `src/data/photos.json`. Exits non-zero if any original is under 1600px wide.
- `npm run models` — rebuild the 3D world's models (`src/world/models/town.glb`) from `scripts/world-models.py`. Needs Blender (`brew install --cask blender`); the first run downloads the glTF compressor through npx. The output is committed, so only run it after editing the script. The clouds are a separate render: `blender -b -P scripts/world-models.py -- clouds <folder>`, then packed by hand into `clouds.webp` (2 × 3 cells).
- `npm run format` — Prettier over `js/jsx/css/html`.

## Design System

Tokens live in `src/index.css`; the reasoning is PRD §6. Token names kept their roles through the redesign; only their values changed.

- **Take colours, fonts and radii from the tokens** (`text-ink`, `bg-bg`, `bg-stone`, `border-divider`, `rounded-md`). Don't hard-code a hex a token already carries.
- **Palette** (sampled from the moodboard): `ink` charcoal `#3e3535`, `nav` `#5c4f4a`, `label` leather `#6e5540`, `accent` forest `#283f23`, `bg` parchment `#ffebd0`, `stone` `#d5c6b1`, `divider` leather at 30%. Sky blue, sunset amber, roof red and meadow green are scene-only colours (P2) and never carry text. `color-scheme: light`.
- **Text never sits on the sky, the scene or the textured wall face.** It sits on parchment (`WIDE` and `.dispatch` panels; the ring plan has its own panel for its caption) or on glass. `label` on stone is 4.1:1 and fails AA for small text. Contrast table: PRD §6.3.
- **Three text roles:** `text-ink` (titles, headings, link labels), `text-nav` (bio, descriptions, tag text, greeting), `text-label` (small numbers, years, meta, eyebrow). The list's entry numbers and "Say hi" are `font-display` in `text-ink`. Don't add new `text-ink/NN` steps for text; pick a role.
- **Links are always underlined** (`UNDERLINE`, thickening to 2px on hover), because forest is 1.03:1 against charcoal and colour alone can't mark a link. Where a link wraps a label plus a year or ↗, the underline goes on the label span only. The accent is still links-only (the soldier's cape in P3 is the one exception).
- **One hover gesture:** the label turns `text-accent`, the underline thickens, and the ↗ nudges 2px up-right, over 150ms `ease-out`. Only colour, decoration and transform change, never layout.
- **Spacing sits on a 4px grid** — Tailwind steps, not one-offs. Exceptions: the `pt-2.5` number nudge and the `::after` tap-target insets.
- **Weights:** text 400, headings and titles 500, never bolder. (Lettering painted in the 3D world may be 600.)
- **Sentence case everywhere** in UI text. Small labels are never uppercase or letter-spaced.
- **Typefaces, by role.** Instrument Serif (`font-display` and `font-title`, one weight, 400): the name, section headings, entry titles, the Places tab, and the first line of every lettered board in the 3D world (`lettering()` in `src/world/textures.js`). Inter (`font-sans` and `font-label`): everything readable, small numbers, years, meta, and the boards' other lines. Original look only: never the show's logo or lettering.
- **Panels are printed notices:** `.dispatch` in `index.css` (dark edge, hairline inside), 3px corners. **What floats over the world is glass:** `.glass` (Places, the bottom bar, and the info cards, whose `.glass-card` tint is thicker, 85%, because they hold paragraphs). On glass, text is `ink` only: nav and label fail AA there. Landmark signs are not glass: they're small opaque notices (`.sign`) that dim while a card is open. Every photo is a taped print (`.print`, `Print` in `Moments.jsx`), in moments and showcases alike. A clip and the slide deck are straight mounted prints (`.print-deck`), because they get played or clicked, not just looked at. Signs stay up on hover and click (they only dim under an open card); the bar never hides.
- **Landmark set pieces:** each entry has a `kit-<slug>` model in `scripts/world-models.py` and a colour and lettering in `src/world/themes.js`. A model that grows taller or wider needs its footprint in `solidsOf` (`layout.js`) grown too, or the scout swings through it; `test/world-travel.test.jsx` catches that. Adding an entry means adding both (`test/world-models.test.jsx` checks), then `npm run models`.
- **Skills (`tags`) show only on the boards in the 3D world**, under a "Skills" heading (`skills()` in `themes.js`); an entry with tags needs a board for them. The list view shows them as a visible "Skills" line (`ListEntry`); the world's cards carry them as screen-reader text only.
- **Two link shapes, and an entry picks one.** `href`: the title is the link (one destination). `links`: a labelled row per destination (FRC's seasons). Neither is fine. Don't give a single-destination entry a `links` array.
- **The "Now" line is written by hand:** `profile.now` in `site.js`, a list of entry titles (Kevin wants an incoming role on it, which dates can't give).
- **Years live on the entry**, at the right of the title row. The `meta` line holds org · role, two slots, categorical facts only.
- **Rules fade to transparent** — `FadingRule`, between entries on a notice board.
- **Keyboard focus** is a 2px `ink` ring, set once in `index.css`.

## The Ground

`Ground` (`src/components/Ground.jsx`) wraps the whole page: `relative isolate`, fixed `pointer-events-none aria-hidden` layers at `z-0`, content in a `relative z-10` layer. Fixed, not absolute: the page scrolls over the ground.

In P1 it holds only the **grain**: one inline SVG `feTurbulence` tile, `multiply` at 5% (it has to multiply on a pale ground, or it vanishes). It's static; the old drift pools, cursor pool and grain step-animation are gone. P2 adds the painted scene planes (sky, mountains, town) inside `Ground`, in the order the PRD gives (§7.1). The wall bands are in the content layer, above the grain, so the wall-face SVG carries its own grain.

Anything painted here must be sized in px or viewport units (`lvh` from P2), never as a percentage of the document, whose length keeps changing.

## Moving between stops

Scrolling glides the camera stop by stop. A link to a stop, or Back and Forward, doesn't scroll through the ones between: `useCamera` fades the card you're on, jumps the page unseen, and flies the camera straight there in 1 to 1.5 s (`fly`), pulling back only as far as keeps both places in view. With reduced motion links are left to the browser. Reduced motion for everything else is handled globally in `index.css`.

## Photos

Org photos go through a pipeline so originals never ship:

1. Drop the original into `photos/<org>/<moment>.jpg` (or `.png`; a second photo in a moment is `<moment>-2`). Originals must be at least 1600px wide.
2. `npm run photos`. It auto-orients each original (phone photos come out upright), writes `public/assets/orgs/<key>-800.webp` and `-1600.webp` with all metadata stripped, and merges the upright size into `src/data/photos.json`.
3. Add the photo to a moment in `site.js`: `{ src: "<org>/<moment>", alt: "..." }`. Alt text is required.
4. Commit the WebPs and `photos.json` (not the original — `photos/` is git-ignored).

**Clips** are photos with `clip: true`: the picture is the poster, and a silent H.264 recording sits beside it at `public/assets/orgs/<key>.mp4` (under 1.5 MB; `npm run photos` doesn't make it). They play only when pressed and load nothing before that. Everything on BruinPlan and Job Agent is the real app on invented data (a made-up student with mocked responses; made-up postings and the repo's example profile). Never capture a real student's audit, the team's live database or Kevin's real `jobs.json`.

To remove a photo: delete it from `site.js`, delete both WebPs (and its `.mp4`), its `photos.json` key, and delete the original. `test/site-data.test.jsx` fails on any half-done add or removal. Everyone pictured has consented to publication (confirmed 2026-12-21).

## Layout Notes

One page: Hero, then three walls — **Experience** (`#experience`), **Projects & Research** (`#work`), **Organizations** (`#orgs`). Contact (`#contact`) sits in the hero, under the banner. Nav: Experience · Projects · Organizations · Contact. Numbering restarts per wall and comes from position.

The hero is a parchment banner hung from a rod (the name blurs into focus letter by letter) beside "Walls Overview", a card holding the `Roster`, so every entry is visible on the first screen. Scrolling doesn't move down a page so much as fly over the town: the camera rests over the whole town for the hero, then dives to each landmark while its card sits beside it; each flight pulls back a little mid-way, and further when it crosses a wall into the next section, so the wall's banners show (right of the pin at `lg`, under it below). One scroll, one stop: every stop is at least a screen tall and the page snaps to each (`scroll-snap-type: y mandatory`, put on `<html>` by `Descent`); a card taller than the screen scrolls through before the next snap. The flight takes the last `90vh` before each stop, and the camera glides after the scroll (a damped follow, `LAG` in `useCamera.js`). The map is cel-shaded (ink outlines, one shade per surface, hard shadows down-right) in a slight bird's-eye tilt: houses, towers, gates and the keep stand up with their faces toward the viewer, and the walls show their stone face below the walk, drawn in north and south halves so nearer things paint over them (`SCENE` in `TownMap`); houses of a colour are one path, to keep the element count down, and each landmark is an emblem of its world set piece in its `themes.js` colour (`Landmarks.jsx`; `test/Landmarks.test.jsx` checks every entry has one). Entry and arrival cards are liquid glass (`.glass glass-card`), and skills are chips under a "Skills" heading. Motion is CSS, `IntersectionObserver` and one scroll-driven `requestAnimationFrame`, each behind `prefers-reduced-motion` or an explicit check; nothing waits on it to show content.

Breakpoints:

- Below `md` — everything stacks to one column.
- `md` (768px) and up — the Roster goes to three columns. An entry keeps its stamp (number · year · meta) on one line above the title at every width, because the cards are too narrow for a stamp column.
- `lg` (1024px) and up — the hero splits into the banner and the route card.

Links always sit stacked under the title. Per-entry case-study pages (`/work/<slug>`) are a non-goal for now; don't split the page by category.

## Version Control

- Tracked in git, pushed to a private GitHub repo: `kvine11/Personal-Portfolio` (https://github.com/kvine11/Personal-Portfolio).
- `CLAUDE.local.md`, `.claude/settings.local.json`, `photos/` (photo originals) and `docs/moodboard/` (reference images that must never be committed) are intentionally git-ignored.
- The user uses **GitHub Desktop** day-to-day rather than the terminal: edit files → review Changes in GitHub Desktop → write commit message → Commit → Push origin.
- The redesign is built on branch `revamp/p1`. Kevin reviews it locally (`npm run dev`) before it merges to `main` or deploys.

## Next Steps

- **P2 (painted scene)** and **P3 (motion)** — see PRD §7 and §11, each with a 2-session budget, a minimum shippable set and a fallback.
- **Tags are user-specified, not inferred.** Don't "correct" them against another source.
- **Org copy is a default** from the original PRD and each org's site; it grows as Kevin does more in each club. The Beli case slides are embedded from a public Google Slides deck: if its sharing is turned off, the card shows a Google sign-in page.
- Adding an entry is a `site.js` edit: `title`, then optional `year`, `meta`, `description`, `tags`, `moments`, and `href`/`links` only if there's something public to link. An open slot is `{}` (`PlaceholderEntry` renders it).
- Descriptions: one or two lines. BruinPlan and Job Agent use Kevin's own wording (2026-12-23), four short parts each, shown by `Showcase`; Kevin confirmed Job Agent's sources and form filling, which its public README doesn't mention yet. Kevin tried that for Rove Miles and went back to the one-liner.
- If a future addition isn't shaped like an entry, that's a layout decision to make deliberately, not to force into a wall.

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec

## Testing

- Run `npm test` (Vitest, one run) or `npx vitest` (watch). Tests live in `test/`; TESTING.md covers the stack, layers and conventions.
- 100% test coverage is the goal — tests make vibe coding safe.
- When writing new functions, write a corresponding test.
- When fixing a bug, write a regression test.
- When adding error handling, write a test that triggers the error.
- When adding a conditional (if/else, switch), write tests for BOTH paths.
- Never commit code that makes existing tests fail.
- Test what the page promises (which link shape an entry gets, numbering by position, what the Now line names), never class names: a design change shouldn't break a test.
