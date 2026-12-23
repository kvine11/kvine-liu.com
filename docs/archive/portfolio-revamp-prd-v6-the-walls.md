# Portfolio Revamp PRD: "The Walls"

Status: v6, final after Goldfish review round 5 (2026-12-21). Accepted at the review cap; P1 build starts.

Source: the Google Doc
[Personal Portfolio PRD](https://docs.google.com/document/d/1455Rc80rC4Y2CNrXXDhbvgAbIJvIqa4Ji68xKA-P7Jc/edit).

Owner: Kevin Liu. Open questions are marked **[Q#]** where they come up and are collected in §15.

Numbers marked *starting value* are tuned during their phase. The PRD fixes the mechanisms and
constraints, not the final pixel values.

## 1. Problem and goal

**Problem.** The current site is a minimal text document. It lists the work but shows nothing of
Kevin's life in UCLA organizations, and it has no visual identity. Kevin wants a portfolio that is
memorable to look at and that adds the clubs he belongs to, with photos.

**Goal.** Rebuild kvine-liu.com as a scroll-driven, painted world inspired by the walled-city setting
of a well-known anime:
- One small original soldier (Kevin) swings on grapple lines as each wall arrives.
- The three walls each hold one section of the site.
- Entry copy carries over unchanged.
- A new **Organizations** section adds photos.

Success means:
- **Content never waits on motion.**
  - Every entry's text is in the DOM on the first client render (checked by `test/App.test.jsx`).
  - No scene or soldier animation gates it.
  - The only fade is `Reveal`'s existing 700ms scroll-in. Anything already in view shows on mount.
  - Checked by hand in Chrome, Safari and Firefox, with reduced motion on and off.
- **The theme reads as craft.** It should read as "this person built something with craft", not as
  fan art.
- **Adding content needs no component changes.**
  - An org or a title-only moment: edit `site.js`.
  - A photo: also drop the original into `photos/` and run `npm run photos`, which writes the
    optimized files and their dimensions.

Non-goals are in §12.

## 2. Decisions made (2026-12-21)

| Decision | Choice |
|---|---|
| Theme depth | Full themed world: a scroll-driven scene with a character and walls |
| Entries not in the PRD | Drop Calorie Tracker, Micrograd and Li-Ion Battery Degradation |
| Rove Miles | Moves from Research to Experience |
| ProbatAI | Ships as "Incoming · Winter 2027" only |
| Character | An original soldier in the anime's general style, built by us |
| Soldier travel | **One continuous soldier** for the whole page, not one per wall |
| Org content | Default copy from the Google Doc and each org's site. It grows as Kevin does more |
| Visual reference | `docs/moodboard/` (8 images, git-ignored) drives the styling (§6) |
| Photos | Originals live in `photos/` (git-ignored) and are never served. Optimized copies are generated into `public/` (§8) |
| Photo consent | Kevin confirms that everyone pictured has agreed to publication |
| Orgs in the hero "Now" line | No. Clubs appear only in the Organizations section |
| Light/dark switch | Removed. The scroll-driven sky is the only change from day to dusk |
| Look | Painted, in the moodboard palette, built in code (§6, §7) |
| P1 deploy | P1 is built on its own branch (`revamp/p1`). Kevin reviews it locally (`npm run dev`) before anything merges to `main` or deploys. The live site stays as it is until he approves |

This replaces the direction recorded in `CLAUDE.md`: minimal, text-only, no graphic marks, one accent
and a cream/dark toggle. `CLAUDE.md` is updated section by section in the phase that changes each one
(§11).

## 3. IP guardrails (non-negotiable)

The site is public and aimed at recruiters, so it is *inspired by* the setting and never copies it.

- **Allowed:**
  - concentric stone walls and a medieval-town skyline
  - grapple-line swinging
  - a soldier with a harness, short cape, belts and twin gas canisters
  - the earthy palette in §6
- **Not allowed:**
  - any character from the show, or their likeness
  - the Survey Corps emblem, or any other faction emblem
  - the show's logo or title type
  - screenshots, frames or music
  - in-world proper nouns as page copy ("Paradis", "Wall Maria/Rose/Sina", "Titan")
- **Wall names.** The walls carry the section names as inscriptions: **Experience**, **Projects &
  Research**, **Organizations**. [Q1]
- **Cape emblem.** Original: a "K" monogram in the style of the existing favicon.
- **Moodboard.** Nothing in `docs/moodboard/` is ever shipped, committed or traced. It is git-ignored
  and kept as mood reference only.

## 4. Information architecture

One page, scrolled top to bottom. From P2, a gap of open sky separates each section from the next
(§7.2).

1. **Hero.** Greeting, name, bio and the derived "Now" line. The Now line lists ongoing Experience and
   Projects entries only. Because the walls are reordered, it now reads "BruinPlan · ARIA · Job Agent",
   which is expected. [Q14]
2. **Wall 1: Experience** (`#experience`). ProbatAI, Rove Miles, FRC Programming.
3. **Wall 2: Projects & Research** (`#work`). BruinPlan, ARIA, Job Agent.
4. **Wall 3: Organizations** (`#orgs`). GRC, UBS, Delta Sigma Pi, UCLA DevX.
5. **Contact** (`#contact`). Unchanged.

Order: Experience first, because it's the strongest recruiting signal. [Q2]

**Nav.** The links are `Experience · Projects · Organizations · Contact`:
- They are plain `href` anchors with no JS.
- `#research` is removed.
- The nav label "Projects" is deliberately shorter than the wall name.

**Numbering.** It restarts in each wall and is derived from position, as it is today.

## 5. Content and data

### 5.1 Data shape

`site.js` keeps its `bands` export, and every band keeps `entries`, so `ProjectEntry` and `nowTitles`
keep working. The bands are:

```js
{ id: "experience", name: "Experience", entries: [...] }
{ id: "work", name: "Projects & Research", entries: [...] }
{ id: "orgs", name: "Organizations", now: false, entries: [...] }
```

There are two new optional fields. The block below shows the fields only and is not a valid module:

```js
// on a band
now: false,          // nowTitles skips bands with now === false

// on an entry (all existing fields unchanged)
moments: [           // orgs only
  {
    title: "Banquet",
    caption: "...",  // optional
    photos: [        // optional. A moment can be title-only
      { src: "dsp/banquet", alt: "..." },
    ],
  },
],
```

- **Why `now: false` exists.** Org entries have no `year` today, so `nowTitles` already skips them.
  The flag enforces the §2 decision once an org gains a "— Present" year. Don't remove it as dead
  code.
- **`src` is a key, not a URL.** The component builds
  `/assets/orgs/dsp/banquet-800.webp 800w, /assets/orgs/dsp/banquet-1600.webp 1600w`. A second photo in
  the same moment uses the key `dsp/banquet-2`.
- **Dimensions come from a manifest.** `npm run photos` writes `src/data/photos.json`, a committed map
  from key to `{ width, height }`, measured after auto-orientation (§8). `Moments` looks each photo up
  by `src` and sets the `<img>` `width`/`height`, so photos never shift the layout. Nobody pastes
  dimensions by hand. If a key is missing from the manifest, `Moments` omits `width`/`height`
  rather than failing; `test/site-data.test.jsx` guarantees no key is missing in the real data.
- **Optional fields.** On any entry, `year` and `description` are optional. `ProjectEntry` already
  guards `year` and will now guard `description` too.
- **Org cards map onto existing fields:**
  - `description` is the overview
  - `tags` are the skills
  - `meta` is the role or committee

### 5.2 Wall 1: Experience

| Entry | Data |
|---|---|
| ProbatAI | `year: "Winter 2027"`, `meta: "Incoming"`. No description, no tags |
| Rove Miles | `title: "Rove Miles"`, `year: "2025"`, `meta: "Rove Miles (YC24) · Harvard Ventures Tech"`. Description and tags carry over from "Rewards Redemption Optimizer" [Q4] |
| FRC Programming | Copy unchanged. Moves from Projects to Experience |

### 5.3 Wall 2: Projects & Research

BruinPlan, ARIA and Job Agent, with copy unchanged. One wall holds both, so the Projects/Research
split goes away.

### 5.4 Wall 3: Organizations

These are defaults until Kevin adds more. The copy comes from the Google Doc and each org's own site.

| `title` | `meta` | `description` | `tags` | `href` |
|---|---|---|---|---|
| Global Research & Consulting | — | UCLA's premier ESG consulting club, advising nonprofits, governments and socially conscious organizations. | Revenue Modeling, Excel, Market Research | [grcucla.com](https://www.grcucla.com/) |
| Undergraduate Business Society | Technology Committee | UCLA's largest student-run business organization. | Claude Code, Internal Improvements | [uclaubs.com](https://uclaubs.com/) |
| Delta Sigma Pi | Xi Omicron chapter | UCLA's premier co-ed business fraternity. | — | [ucladsp.com](https://www.ucladsp.com/) |
| UCLA DevX | — | UCLA's product development organization, where I build BruinPlan. | Website Development, Version Control, CI/CD, Cross-team Collaboration | [ucladevx.com](https://ucladevx.com/) |

Moments:
- **GRC:** Halloween Fundraiser and Beli Case Competition. Both are title-only for now, and the Beli
  slides stay unlinked. [Q17]
- **DSP:** one photo each. Kevin approves all alt text.

  | Moment | Key | Original | Alt |
  |---|---|---|---|
  | Banquet | `dsp/banquet` | 2048×1536 | Delta Sigma Pi members in formal wear on a curved staircase at banquet |
  | Ami Social | `dsp/ami-social` | 3000×2250 | Delta Sigma Pi members making the fraternity hand sign under string lights at night |
  | Santa Monica | `dsp/santa-monica` | 2048×1536 | Eight Delta Sigma Pi brothers arm in arm on the beach at Santa Monica |

  The Google Doc says "Amis Social", but the file says "Ami Social". The file name wins until Kevin
  corrects it.

## 6. Design direction (from `docs/moodboard/`)

### 6.1 Principles

1. **Golden-hour, painted light.** A painted sky behind the page fades from afternoon blue at the hero
   to amber dusk at the innermost wall. It has low sun, soft god rays and haze.
2. **Monumental, plain walls.** The walls are pale stone, very wide, and cut into regular vertical
   panels with buttresses, with a darker band at the parapet. They read through scale and
   repetition, not ornament.
3. **Tiny humans, huge world.** The soldier is about 48–72px tall. The difference in scale carries the
   drama and keeps the character from upstaging the content.
4. **Diagonal motion on taut lines.** The body pitches forward, the cape streams behind, and two thin
   bright lines pull tight. The swing is a fast arc, then the soldier comes to rest.
5. **Layered depth.** Sky, mountains and town move by parallax in the gaps between walls. The wall bands
   scroll with the page, and haze lightens the far layers.

### 6.2 Palette and tokens

Colours are sampled (approximately) from `Attack On Titan Color Palette.jpeg`. Token names keep their
meaning and only their values change. Chip and link classes change as listed in §6.4 and §7.2.

| Token | Value | Use |
|---|---|---|
| `ink` | charcoal `#3E3535` | Titles, headings, body, inscriptions |
| `nav` | `#5C4F4A` | Secondary text: bio, descriptions, tag text |
| `label` | leather `#6E5540` | Numbers, years, meta, eyebrow |
| `accent` | forest `#283F23` | **Links only**, plus the soldier's cape |
| `bg` | parchment `#FFEBD0` | Every text panel |
| `stone` (new) | `#D5C6B1` | Wall face, inscription plaques, chip fill |
| `divider` | `color-mix(in srgb, #6E5540 30%, transparent)` | Rules, chip borders, the P1 plaque edge |

Other values:
- **Scene-only colours.** Sky blue, sunset amber, roof red and meadow green never carry text.
- **Focus ring.** Stays `ink`.
- **Color scheme.** `color-scheme: light`.

### 6.3 Text surfaces and contrast

No text is ever set directly on the sky, the scene or the textured wall face:
- **Panels.** The nav, hero, notice boards and contact are parchment panels.
- **Inscriptions.** Each sits on a flat, untextured stone plaque.
- **Hanging numbers.** Every panel uses the same padding:
  `mx-auto max-w-[840px] px-6 md:px-16 lg:pl-28 lg:pr-16`. At `lg` the numbers hang `-ml-23` (92px)
  into the 112px left padding, so they land 20px inside the parchment. Hero and board share the left
  padding, so entry titles still line up with the hero text.

| Text | Surface | Contrast |
|---|---|---|
| `ink` | parchment | 10.2:1 |
| `nav` | parchment | 6.8:1 |
| `label` | parchment | 5.9:1 |
| `accent` | parchment | 9.9:1 |
| `nav` (chip text) | `stone/50` on parchment | 5.7:1 |
| `ink` (inscription) | stone plaque | 7.1:1 |

`label` on stone is 4.1:1 and fails AA for small text. That's why numbers never sit on stone.

### 6.4 Links

The accent is 1.03:1 against `ink`, so colour alone can't mark a link.

- **Class.** Every text link gets
  `underline decoration-accent decoration-1 underline-offset-4 hover:decoration-2`.
- **Where it applies.** Nav anchors, linked entry titles, link-row labels and contact links. Contact
  drops its current `border-b`.
- **Which element.** Where a link wraps a label plus a year or ↗, the class goes on the label span
  (using `group-hover:decoration-2`), so the ↗ and the year are never underlined.
- **Hover.**
  - Linked titles and row labels also turn `text-accent`.
  - The ↗ nudges up and to the right.
  - Only colour, decoration thickness and transform change, never layout.
- **Arrows.** All external text links keep their ↗.
- **Photo links.** These get no underline (§7.2).

### 6.5 Type

- **Inscriptions.** **Cinzel** (Google Fonts, OFL) at weight 600 only, as token
  `--font-display: "Cinzel", Georgia, serif`. [Q16]
- **Everything else.** Schibsted Grotesk and JetBrains Mono stay for body text, labels and chips.

## 7. The world: scene and soldier

### 7.1 Scene layers

**`Ground` hosts the scene.** `src/components/Ground.jsx` already renders the wrapper this design
needs: `relative isolate`, fixed `aria-hidden pointer-events-none` layers, and a `relative z-10`
content layer.
- **P1** strips it to that wrapper: the drift and cursor layers and the rAF loop are removed. The
  grain stays as one static overlay (its step animation is removed). Because the ground is now pale,
  the base `.ground-grain` rule takes the old cream values: `mix-blend-mode: multiply; opacity: 0.05`.
  This grain textures the sky and scene planes, so those SVGs don't repeat it.
- **The walls are the one exception.** Wall bands sit in the content layer, above the grain, so
  `wall-face.svg` carries its own `feTurbulence` grain with `stitchTiles="stitch"`, and its
  displacement stays clear of the tile edges so the repeat shows no seams.
- **P2** adds the fixed planes below inside it, at `z-0`.

Each plane is a static SVG file in `public/scene/`, loaded as `<img alt="">` or a CSS background.

| Plane | Loaded as | Box | Motion (*starting values*) |
|---|---|---|---|
| `sky-day.svg` | `<img>` | `fixed inset-x-0 top-0`, `100vw × 100lvh`, `object-fit: cover` | none. It's the resting sky |
| `mountains.svg` | `<img>` | `fixed bottom-0`, 100vw × 100lvh, `object-fit: cover; object-position: bottom` | `translate: 0 15vh` → `0 0` over the full `scroll()` timeline |
| `town.svg` | `<img>` | as `mountains` | `translate: 0 35vh` → `0 0` over the full `scroll()` timeline |
| `sky-dusk.svg` | CSS background on an empty `div` in `Ground`, declared **only inside the motion gate** (§7.4) | as `sky-day` | `opacity` 0 → 1 over the full `scroll()` timeline |

- **Parallax direction.** The town and mountains start low and rise into place as you scroll deeper,
  so the bottom edge is always flush and the sky shows above them. In the static state both sit at
  `translate: 0 0`.
- **SVG fit.** Mountains and town use `preserveAspectRatio="xMidYMax slice"`.
- **Dusk.** The static state never downloads `sky-dusk`. Its `div` is added in P3.
- **DOM order** inside `Ground`: sky-day, sky-dusk, mountains, town, grain. All planes share `z-0`,
  so this order keeps dusk behind the mountains and town.
- **Why `lvh`.** On phones the URL bar collapses during scroll. `vh`-sized boxes would resize and
  re-rasterize the filter SVGs mid-scroll; `lvh` boxes don't change size.

**Wall bands** sit in normal page flow. From P2 each band stacks three CSS backgrounds:
- `wall-parapet.svg`: `repeat-x`, top
- `wall-face.svg`: repeats on both axes, tile about 320×240 (*starting value*)
- `wall-grass.svg`: `repeat-x`, bottom

So a wall of any height keeps its parapet on top and grass at its foot. The fixed scene has no wall
plane.

**Painting in code.** There is no painted art and no shippable reference, so each SVG builds the look
itself:
- multi-stop gradients for light and atmosphere
- `feTurbulence` plus `feDisplacementMap` for brushy, uneven edges
- soft radial gradients for god rays
- blur for haze

Canvas grain comes from the shared `Ground` overlay, except on the wall face (above).

**Performance.**
- **When the SVGs re-rasterize.** Filter-heavy SVGs re-rasterize when display size or DPR changes
  (resize, zoom, rotation). Given the stable `lvh` box sizes, that never happens on scroll. Scroll
  animates only `opacity` and transforms (`translate`, `rotate`).
- **No filters on live elements.** No filter is applied to a live DOM element.
- **Bundle.** None of this SVG lives in the JS bundle.
- **Byte budget.** Each SVG must be ≤ 60 KB, asserted in `test/site-data.test.jsx`.
- **Raster budget.** Filter cost grows with pixels and DPR, not bytes. So during P2:
  - scene first paint under 300ms with a 4× CPU throttle, measured by hand in the Performance panel
  - a mobile Lighthouse run and a desktop Lighthouse run at 1200px, target LCP under 2.0s
- **Fallback.** If a layer misses the raster budget, author it in SVG but ship it pre-rasterized.
  It removes all client filter cost, Safari included (§13):
  - **Source.** The layer's SVG moves to `scene-src/` (not served).
  - **Script.** `scripts/scene.mjs` (`npm run scene`) renders it with `sharp` to
    `public/scene/<layer>-1x.webp` and `-2x.webp`: 1440 and 2880px wide for full-viewport planes,
    the tile size and double for wall tiles. The outputs are committed.
  - **Loading.** Planes use `<img srcset>`; wall backgrounds use `image-set()`.
  - **Budget.** Each WebP is ≤ 150 KB, asserted in `site-data`.
  - **Re-check.** `sharp` renders with librsvg, not the browser, so the layer goes back through the
    P2 checkpoint and is re-measured for LCP.
  - **Mobile.** A real-device scroll check on a phone is part of the P2 checkpoint.

**Build order and minimum set.** P2 builds the layers in this order:
1. `sky-day`
2. the three wall files
3. `mountains`
4. `town`

The minimum shippable set is `sky-day` plus the wall files. `sky-dusk` is built in P3, where it first
becomes visible.

**P2 checkpoint and budget.**
- **Budget.** 2 working sessions.
- **Checkpoint.** Kevin compares the scene to the moodboard and re-measures inscription contrast on the
  painted plaque.
- **Outcome.** He either accepts it or asks for one more texture pass. After that pass, the layers that
  pass ship, and any remaining layer becomes its own follow-up.

### 7.2 Layout

**App markup.**

```text
<Ground>                      relative isolate
├── fixed planes              z-0, aria-hidden (P2; sky-dusk div in P3)
├── grain overlay             aria-hidden (P1)
├── <Soldier/>                fixed, z-20, aria-hidden (P3)
└── <div relative z-10>
    ├── NavBar
    ├── <main> Hero, Walls </main>
    └── Contact
```

**Width.**
- The `max-w-[840px]` cap comes off `App`.
- NavBar, Hero, each notice board and Contact each apply the panel classes in §6.3 themselves.
- Wall bands span the full page width.

**Spacing between sections.**
- **P1:** ordinary `py-16` spacing. There is no sky yet, so tall gaps would be blank parchment.
- **Once `sky-day` ships** (P2), and only then: a 40vh gap above Wall 1, between each pair of walls, and below Wall 3. The fixed scene
  shows through these gaps, and they are the open sky the soldier swings across. The hero and contact
  panels sit in the open sky.

**Parchment panel.** `rounded-md bg-bg` plus the §6.3 padding.

**The `Wall` component** lives in `Walls.jsx` and is rendered as `<Wall key={band.id} band={band} index={i}/>`.
The wall `<section>` has no `overflow` rule, so `StaticSoldier` can stand above its top edge.
- **P1:** a full-width `<section id={band.id}>` with `bg-stone`.
- **P2:** the three wall backgrounds (§7.1), via a `wall-band` class in `index.css`.
- **P3:** the `<h2>` gets `` style={{ viewTimelineName: `--wall-${band.id}` }} ``. The first wall
  (`index === 0`) renders `<StaticSoldier/>`. Walls has no other special case for a band.

Inside it:
- **Inscription.** A plaque wrapper (`relative`, centred above the notice board) holds a flat
  `bg-stone rounded-sm px-8 py-3` plaque with a real `<h2>`:
  - Cinzel 600, `clamp(28px,6vw,40px)`, `tracking-[0.04em]`, `text-ink`
  - a carved `text-shadow`, *starting value* `0 1px 0 rgb(255 255 255 / 0.35)`
  - in P1 only, a `border border-divider` edge, because a stone plaque on a flat stone wall is
    otherwise invisible. P2 drops it.
- **Notice board.** Below the inscription, a parchment panel. It keeps `FadingRule` between entries
  and the `lg:-ml-23` hanging numbers.
- **Spacing.** The band has `py-16`, and there is a `mt-8` gap between the plaque and the board.

**Moments.** `<Moments moments={entry.moments}/>` renders in `ProjectEntry` after the tags and before
the link rows.

```text
<div class="mt-6 flex flex-col gap-6">
  per moment:
    <h4>   always. Mono font-mono text-xs text-label when the moment has no caption and
           no photos; text-[15px] text-ink otherwise
    <p class="text-nav">   optional caption
    <div class="grid gap-4 md:grid-cols-2">   optional photos
</div>
```

**Photo markup.** Each photo is:

```html
<a href="…-1600.webp" target="_blank" rel="noreferrer">
  <img src="…-800.webp" srcset="…-800.webp 800w, …-1600.webp 1600w"
       sizes="(min-width: 768px) 300px, 100vw"
       width height loading="lazy" decoding="async" alt="…">
  <span class="sr-only">(opens full size)</span>
</a>
```

The `<img>` takes `width` and `height` from `photos.json`. There is no underline on photo links.

**Chips.** `border-divider bg-stone/50`, replacing `border-ink/16 bg-ink/5`.

**NavBar.** The `ThemeToggle` and the hairline separator that only existed to set it apart are both
deleted.

**Contact.** Its "Say hi" label column also hangs `lg:-ml-23`, so it still lines up with the entry
numbers. GitHub and LinkedIn stay as they are, with no ↗ added.

**PlaceholderEntry** stays even though no entry needs it after §5: `{}` is still the documented
open-slot shape.

### 7.3 The soldier: one persistent figure

`Soldier.jsx` exports:
- **default `Soldier`:** the fixed soldier, mounted in `Ground` at `z-20`, `aria-hidden`,
  `pointer-events: none`.
- **named `StaticSoldier`:** rendered by the first `Wall` (§7.2), `aria-hidden`. It sits `absolute`
  against the plaque wrapper, standing on the band's top edge above the plaque's right corner (offsets
  are *starting values*). It is always in the DOM, and a CSS rule inside the motion gate hides it.
- **One figure.** Both render the same figure SVG component and differ only in placement and
  animation, so the IP review and any art change cover one drawing.

**Rest pose.** The fixed soldier rests standing in the **right gutter**, vertically centred:
`right: max(24px, calc((100vw - 840px) / 4 - 36px))`. With the 1200px motion gate (§7.4), the real
gutter is at least 165px even with a classic 15px scrollbar.

**Structure.**

```text
.soldier (fixed, rest position)
└── .soldier-figure        swing: rotate + translate around transform-origin
    ├── .soldier-lines     opacity only; the lines run from the hands to the pivot
    ├── body
    └── .soldier-cape      idle sway
```

**Swept box (hard constraint).** The figure, its lines, its arc and its rotation stay inside a
140px-wide box in the gutter. The lines end exactly at the `transform-origin`, which sits up and to
the right of the figure, inside the gutter. Because the lines are children of the swinging element,
they swing with it and never extend past the pivot. The keyframes below are tuned until the swept
box fits; when the two disagree, the box wins. Nothing the soldier draws ever reaches a panel.

**Figure.** An original SVG with a body, a cape, two arms and its line paths. Replacing it later is an
ordinary code change.

**One closed arc per wall.** As each wall's inscription crosses the middle of the viewport:
1. the soldier fires its lines
2. swings out on a pendulum arc
3. returns to the rest pose

Because the figure stays fixed while the page scrolls past, it reads as one soldier travelling the
whole way. Because every arc ends where it started, nothing accumulates and the soldier can't drift
off-screen.

**Timelines.**
- **Declaration.** Each wall's `<h2>` declares its view timeline by inline style (§7.2):
  `--wall-experience`, `--wall-work` or `--wall-orgs`.
- **Scope.** `timeline-scope` on `<body>` lists all three, so the fixed soldier can use them.
- **Range.** `cover 45% cover 70%`. Headings are small and a whole wall apart, so ranges never overlap.
- **State at load.** On viewports up to about 1300px tall, the soldier is at rest at load (the
  Experience heading sits below 45%). Taller viewports may load partway into the first arc. This is
  accepted.

**Composition: one element, three animations.** Outside its range, an animation with the default
`fill-mode: none` has no effect, and the three ranges never overlap. So a single element can carry
all three:

```css
.soldier-figure {
  animation: swing linear, swing linear, swing linear;
  animation-timeline: --wall-experience, --wall-work, --wall-orgs;
  animation-range: cover 45% cover 70%;
  transform-origin: 120% -120%; /* starting value: the pivot, where the lines end */
}
.soldier-lines { /* same three timelines, keyframes lines-on: opacity 0 → 1 → 0 */ }
```

- **Ordering.** Write the `animation` shorthand first, then `animation-timeline` and
  `animation-range`. The shorthand resets those two properties.
- **Pivot.** `transform-origin` sits where the lines end, so the figure swings as a pendulum
  instead of spinning in place.
- **Properties.** Keyframes use the individual `translate` and `rotate` properties, not the
  `transform` shorthand, so their composition order is fixed.
- **Verify first.** At the start of P3, confirm in Chrome that three animations on one element behave
  this way. If a browser misbehaves, fall back to nested wrappers, one animation each (§13).

**Keyframes** (*starting values*):
- `rotate`: 0° → −35° → +20° → 0°
- arc apex at `translate: -24px -40px`
- the arc returns to `translate: 0 0` at 100%

**Idle.** A short CSS loop sways the fixed soldier's cape, inside the motion gate. There is no
scroll detection. The static soldier doesn't sway.

### 7.4 Motion rules

**The gate.** Every scene and soldier animation (dusk cross-fade, parallax, swing and idle) is declared
only inside both of these:

```css
@supports (animation-timeline: view()) and (timeline-scope: none)
@media (prefers-reduced-motion: no-preference) and (min-width: 1200px)
```

**Static state.** This applies whenever the gate fails: reduced motion, screens under 1200px, Firefox,
and any browser without support.
- **Scene.** Day sky only. Mountains and town show at `translate: 0 0`, and `sky-dusk` is never fetched.
- **Soldier.** The fixed soldier is `display: none`, and `StaticSoldier` shows.
- **No JS** is involved.

**Layout rules that keep timelines working.**
- Ancestors of the wall headings use `overflow: clip`, never `overflow: hidden`. `hidden` makes the
  element a scroll container and silently re-targets the view timeline.
- No `transform`, `filter`, `will-change: transform`, `contain: paint`/`layout` or `backdrop-filter`
  on any ancestor of the fixed layers or the soldier. Each of these gives fixed descendants a new
  containing block.

**Why the gate is explicit.** The global reduced-motion rule in `src/index.css` only shortens
durations, which probably doesn't stop scroll-driven timelines. This is verified in a browser in P3.

**Browser support.** At the start of P3, check MDN and caniuse for `view()`, `timeline-scope` and
`animation-range`, and record the date checked. If Safari lacks one of them, the swing ships
Chromium-only, and Safari gets the static state through `@supports`.

## 8. Photos

**Originals.** Stored as `photos/<org>/<moment>[-<n>].<ext>`.
- **Git-ignored.** The 14.6 MB `ami-social.png` would otherwise stay in history forever.
- **Backup.** The repo has no copy of the originals, so **Kevin keeps a backup outside the repo**.
- **History.** They were moved from `public/assets/` on 2026-12-21 and were never committed.

| File | Size |
|---|---|
| `photos/dsp/banquet.jpg` | 2048×1536, 0.5 MB |
| `photos/dsp/santa-monica.jpg` | 2048×1536, 0.6 MB |
| `photos/dsp/ami-social.png` | 3000×2250, 14.6 MB |

**`npm run photos`.** Runs `scripts/photos.mjs`, using `sharp` as a new devDependency whose version is
pinned by `package-lock.json`.
- **Shape.** The script exports `async run({ src, out, manifest })`, which resolves to
  `{ written: string[], failed: { key, reason }[] }` and never throws for a bad input file. The CLI
  entry (detected with `import.meta.url === pathToFileURL(process.argv[1]).href`) calls it with
  `photos/`, `public/assets/orgs/` and `src/data/photos.json`, prints the results, and sets
  `process.exitCode = failed.length ? 1 : 0`. Tests call `run()` on a temp directory.
- **Inputs.** `.jpg`, `.jpeg` and `.png` files under `src`.
- **Pipeline, per file:** `sharp(input).rotate()` (auto-orient from EXIF), then resize, then encode.
- **Outputs.** `<out>/<org>/<moment>[-<n>]-{800,1600}.webp`:
  - WebP quality 80
  - all metadata stripped
  - existing outputs overwritten
- **Manifest.** It merges each processed key's post-orientation `{ width, height }` into
  `manifest`, keeping every other key, and writes it with sorted keys and 2-space indentation so
  diffs stay stable.
- **Too-narrow originals.** If an original is narrower than 1600px after orientation, it goes in
  `failed`, nothing is written for that file, and the other files still process.
- **Missing `src`.** If `photos/` is absent (for example on a fresh clone), it resolves to
  `{ written: [], failed: [] }` and logs that. It never deletes outputs or manifest entries.

**Generated files.** The `.webp` outputs and `photos.json` are committed, so `npm run build` never runs
`sharp`. `sharp` is still installed as a devDependency.

**Removing a photo** takes three steps:
1. edit `site.js`
2. delete both `.webp` files and the key's `photos.json` entry
3. delete the original

The orphan checks in §10 catch a forgotten delete. Complete removal from a *public* repo would need a
history rewrite, and hosts that keep old or preview deploys need those purged too. The repo is private
today.

**Moodboard.** It lives in `docs/moodboard/`, which is git-ignored and outside `public/`.

## 9. Architecture and files

The component tree is in §7.2.

| Path | Phase | Action |
|---|---|---|
| `src/data/site.js` | P1 | Three bands (§5.1), org entries and moments, new `navLinks` |
| `src/data/photos.json` | P1 | Generated by `npm run photos` and committed |
| `src/lib/years.js` | P1 | `nowTitles` skips bands with `now === false` |
| `src/components/Projects.jsx` → `Walls.jsx` | P1, P2, P3 | P1: `Wall(band, index)`, plaque `<h2>`, notice board. P2: `wall-band` class. P3: inline `viewTimelineName`, `StaticSoldier` in the first wall |
| `src/components/ProjectEntry.jsx` | P1 | `<Moments>`, skip a missing description, link underline, new chip classes |
| `src/components/Moments.jsx` | P1 | New. Reads `photos.json` |
| `src/components/NavBar.jsx`, `Hero.jsx`, `Contact.jsx` | P1 | Panel classes (§6.3), link underline. NavBar drops `ThemeToggle` and its hairline |
| `src/components/Ground.jsx` | P1, P2, P3 | P1: strip to wrapper plus static grain. P2: fixed scene planes. P3: `sky-dusk` div, mount `Soldier` |
| `src/components/ThemeToggle.jsx`, `BandHeading.jsx` | P1 | Delete |
| `src/components/PlaceholderEntry.jsx`, `Reveal.jsx`, `FadingRule.jsx`, `Eyebrow.jsx` | — | Keep |
| `src/App.jsx` | P1 | Drop the 840px cap, keep `<main>` around Hero and Walls |
| `src/index.css` | P1, P2, P3 | P1: re-point tokens, add `stone` and `--font-display`, set `color-scheme: light`, remove the `[data-theme]` overrides, the drift and cursor layers and the grain step animation. P2: scene and `wall-band` styles. P3: timelines, keyframes, `sky-dusk`, all behind the gate |
| `index.html` | P1 | Remove the inline theme script, add Cinzel 600 to the fonts link |
| `public/assets/orgs/dsp/{banquet,ami-social,santa-monica}-{800,1600}.webp` | P1 | Generated and committed (six files; later photos follow the same pattern) |
| `public/assets/bbq-ink.svg` | P1 | Delete |
| `scripts/photos.mjs` | P1 | New |
| `package.json`, `package-lock.json` | P1 | `photos` script, `sharp` devDependency |
| `.github/workflows/test.yml` | P1 | Add an `npm run build` step |
| `.gitignore` | P1 | `photos/` and `docs/moodboard/` (both already added, commit with P1) |
| `TESTING.md` | P1 | Update references to deleted and renamed tests, drop "the theme choice persists", document the node-environment data and script tests and their naming |
| test files | P1, P2, P3 | See §10 |
| `public/scene/sky-day.svg`, `wall-parapet.svg`, `wall-face.svg`, `wall-grass.svg`, `mountains.svg`, `town.svg` | P2 | New |
| `public/scene/sky-dusk.svg` | P3 | New |
| `scene-src/<layer>.svg`, `scripts/scene.mjs`, `public/scene/<layer>-{1x,2x}.webp`, `scene` npm script | P2, only if a layer misses the raster budget | Pre-rasterize fallback (§7.1) |
| `src/components/Soldier.jsx` | P3 | New: default `Soldier`, named `StaticSoldier`, one shared figure SVG |
| `CLAUDE.md` | P1, P2, P3 | See §11 |

## 10. Testing

Tests check what the page promises, not class names, as `TESTING.md` requires.

| File | Phase | Change |
|---|---|---|
| `test/years.test.jsx` | P1 | Update: `nowTitles` skips a `now: false` band, and its entries never reach the Hero Now line |
| `test/Projects.test.jsx` → `test/Walls.test.jsx` | P1 | Update: three bands, numbering restarts per band, each band has a real `<h2>` and anchor id |
| `test/ProjectEntry.test.jsx` | P1 | Add the four cases listed below |
| `test/App.test.jsx` | P1, P2, P3 | New. Renders `<App/>` with the real data (listed below) |
| `test/photos.test.jsx` | P1 | New, `// @vitest-environment node`. Calls `run()` on fixtures generated into a temp directory (listed below) |
| `test/site-data.test.jsx` | P1, P2 | New, `// @vitest-environment node`. Imports the **real** `site.js` (listed below) |
| `test/ThemeToggle.test.jsx` | P1 | Delete, with the component |

New `ProjectEntry` cases:
1. An entry with `moments` renders each moment title, queried by role heading, level 4.
2. A moment with no photos renders no `<img>`.
3. An entry with no `description` renders no description paragraph.
4. A photo for key `dsp/banquet` (and a `-2` key) is a link whose accessible name includes its alt.
   Its `href` and `srcset` point at the expected `.webp` paths. The test mocks `photos.json` with
   both keys.

`App` assertions:
- every titled entry and every moment title is present on first render
- every `navLinks` href resolves to a rendered element id
- from P2: the scene layer (`data-testid="scene"`) is `aria-hidden`
- from P3: both soldiers (`data-testid="soldier"`, `"static-soldier"`) are `aria-hidden`

`photos` cases:
- a 1599px-wide input lands in `failed`, writes nothing for that file, and a valid file beside it
  still processes
- a missing source directory resolves to empty lists and leaves existing outputs and the manifest
  untouched
- a 2000px input **written with EXIF** (Make and GPS) produces both widths whose
  `metadata().exif === undefined`, and a correct manifest entry
- an input with an EXIF orientation tag comes out upright, has no EXIF, and its manifest entry is
  post-rotation
- the manifest merges: an existing unrelated key survives a run
- a `-2` key maps to the expected output names

`site-data` assertions:
- every photo has a non-empty `alt` and a `photos.json` entry, and every `photos.json` key is
  referenced by some photo
- both widths exist for every photo key
- every `.webp` under `public/assets/orgs/` is referenced by some photo, so there are no orphans
- `public/assets/orgs/` contains only `.webp` files
- `public/` holds no `.jpg`, `.jpeg` or `.png` other than `apple-touch-icon.png`
- no `.js`, `.jsx`, `.css`, `.html` or `.svg` file under `src/`, `index.html` or `public/` contains
  the path segments `/photos/` or `docs/moodboard`
- from P2: every `public/scene/*.svg` is ≤ 60 KB, and any `public/scene/*.webp` is ≤ 150 KB

CI runs `npm test` and `npm run build`.

Not automated:
- the §6.3 contrast table, plus the plaque re-measure at the P2 checkpoint
- the §7.1 raster budget and the mobile and desktop Lighthouse runs, in P2 and before each deploy
- the §1 content check in three browsers, with reduced motion on and off
- the soldier's swept box at 1200px with a classic scrollbar, in P3
- a real-device phone scroll check, in P2
- the P2 and P3 checkpoints

## 11. Delivery phases

Each phase ends with CI green (`npm test` and `npm run build`). P1 is built on the `revamp/p1`
branch and reviewed locally by Kevin before it merges or deploys (§2).

| Phase | Scope | `CLAUDE.md` sections updated | Done when |
|---|---|---|---|
| **P1: Content baseline** | Data, the three walls with ordinary spacing, orgs and moments, the photos pipeline and manifest, token re-point, Cinzel, link underline, panel padding, toggle and theme removal, `Ground` stripped to the wrapper, `bbq-ink.svg` removal. The page background is parchment and walls are flat `stone` | Project Overview, Project Structure, Commands, Design System, Theme (delete), The Ground (rewrite for the stripped wrapper), The BBQ Logo (delete), Scroll Reveal (fix references to `Projects` and `BandHeading`), Layout Notes, Next Steps, Version Control (ignored folders), Testing | Every entry and photo renders, the §10 P1 tests pass, and Kevin has reviewed the branch locally |
| **P2: Painted scene** | Scene planes in `Ground`, the six P2 SVGs in §7.1 order, the wall-band backgrounds, the 40vh open-sky gaps (only once `sky-day` ships). No motion. **Budget: 2 sessions** | The Ground (scene layers) | Kevin signs off at the P2 checkpoint, every SVG is ≤ 60 KB, the raster budget is met (or the layer is pre-rasterized), and inscription contrast is re-measured |
| **P3: Motion** | Minimum set first: `StaticSoldier`, parallax, `sky-dusk` and its cross-fade. Then additively: the fixed soldier, named timelines, the swing, idle sway. All behind the §7.4 gate. **Budget: 2 sessions** | Scroll Reveal (motion additions), new Motion section | The swing works in Chrome (and in Safari if the support check passes). Firefox, under-1200px screens and reduced motion show the static state. The swept box clears every panel at 1200px. Kevin passes the IP and quality review. If the swing fails its budget or the checkpoint, the static soldier ships everywhere and the swing becomes a follow-up |

## 12. Non-goals

- Per-entry case-study pages (`/work/<slug>`).
- A CMS. Content stays in `site.js`.
- Sound.
- Prerendering or SSR. The site stays client-rendered.
- A Firefox swing polyfill.
- The swing on screens under 1200px.
- A lightbox, carousel or in-page photo viewer, until some moment has two photos.
- Analytics.

## 13. Alternatives considered

The bundle sizes below are approximate.

| Choice | Picked | Rejected, and why |
|---|---|---|
| Org data | Orgs as entries in `bands` | **A separate `orgs` export:** needs a second renderer and a second numbering path, while `ProjectEntry` already renders title, meta, description and chips |
| Scroll animation | Native CSS scroll timelines | **GSAP ScrollTrigger** (~25 KB) and **Motion** (~18 KB): both add JS to every scroll frame. Native costs 0 KB, and unsupported browsers get the static state |
| Soldier travel | One fixed figure, a closed arc per wall, three animations on one element on heading view timelines | **One soldier per wall:** ruled out by the §2 decision. **Cumulative legs that carry the figure between screen positions:** need deltas, `fill-mode` and section-independent ranges, and can drift off-screen. **Nested wrappers, one animation each:** works, but adds three elements for no gain while ranges never overlap. Kept as the P3 fallback if a browser misbehaves |
| Scene host | Reuse `Ground` | **A new `Scene` component plus hand-written wrapper markup in App:** duplicates what `Ground` already is |
| Painted scene | Static SVG files with paint filters, loaded as `<img>` or CSS backgrounds | **Inline SVG:** filters repaint on scroll and it bloats the bundle. **Canvas/WebGL:** heavy JS and hard to gate. **Hand-painted raster plates:** need painted art that doesn't exist. **SVG source pre-rasterized offline with `sharp`:** removes client filter cost but costs bytes and a build step. Named fallback for any layer that misses the §7.1 raster budget |
| Wall art | Three tiling backgrounds per band | **A single repeated SVG:** can't keep the parapet at the top and the grass at the bottom at any band height |
| Soldier art | SVG parts with CSS transforms | **Sprite sheet:** needs frame-by-frame art. **Lottie or Rive:** about 50 KB of runtime plus an authoring tool |
| Image pipeline | One-off `sharp` script with committed outputs and a dimensions manifest | **`vite-imagetools`:** runs `sharp` on every build, so the host would need the originals. **Hand export:** easy to forget one of the widths. **Pasting printed dimensions into `site.js`:** a manual step that then needs a test to catch mistakes |
| Photo viewing | Link to the 1600w file | **Native `<dialog>`:** jsdom 30 has no `showModal`, so its tests would only exercise a stub. It isn't needed while every moment has one photo |
| Day/dusk | Scroll-driven sky cross-fade | **A toggle:** a second time-of-day axis, and the accent is 1.03:1 on charcoal |

## 14. Risks and mitigations

| Risk | Impact | Mitigation | Check |
|---|---|---|---|
| Painting in code reads as flat | The theme misses the moodboard | Budgeted texture passes, and the minimum layer set ships | P2 checkpoint |
| Visible seams in the tiled wall face | Reads as cheap | `stitchTiles="stitch"`, displacement kept off tile edges | P2 checkpoint |
| SVG filters are slow to rasterize (Safari, high DPR) | Slow first paint, poor LCP | ≤ 60 KB per SVG, filters only in static files, re-rasterized only on resize or zoom; pre-rasterize any layer that misses budget | §7.1 raster budget, mobile and desktop Lighthouse in P2 |
| Cross-wall timelines unsupported or buggy | The soldier doesn't swing | `@supports` gate to the static state; Chromium-only if Safari fails; nested-wrapper fallback | P3 support check, manual run |
| The soldier covers content | Fails the §1 goal | Right gutter, 140px swept box, lines aim away from content, `pointer-events: none`, gate at 1200px | Manual check at 1200px with a classic scrollbar, and at 1440px |
| Scroll jank | Feels broken | No motion under 1200px. Only `opacity` and transforms animate. `lvh` boxes stop phone URL-bar resizes | Lighthouse, manual scroll |
| The theme slows a recruiter's scan | Fails the goal | All text on parchment or plaques. Content never waits on motion. No tall empty gaps before the sky exists | `test/App.test.jsx`, §1 content check |
| Third-party photos | Privacy | Consent confirmed 2026-12-21. Removal is three steps (§8) | The orphan check catches a half-done removal |
| Location or camera metadata in outputs | Privacy | `sharp` strips all metadata | `test/photos.test.jsx` |
| Sideways phone photos | Broken layout | Auto-orient before resize; manifest measured after orientation | `test/photos.test.jsx` |
| The moodboard or originals get committed or deployed | IP and size exposure | Both are git-ignored and outside `public/` | `git check-ignore`, `test/site-data.test.jsx` |
| Committed `.webp` files grow the history | Repo size | About 150–300 KB per photo across both widths, acceptable up to about 100 photos. Revisit beyond that | none needed |
| The reduced-motion rule misses scroll timelines | Motion for users who opted out | Explicit `@media` gating (§7.4) | Manual check with the OS setting in P3 |
| IP drift (the soldier resembles a show character) | Takedown or a bad impression | §3 guardrails, an original emblem, no tracing | Kevin's P3 review |

## 15. Open questions

**Resolved 2026-12-21:**
- **Q3** ProbatAI: "Incoming · Winter 2027" only.
- **Q5–Q7** Org copy (§5.4).
- **Q8** DevX mentions BruinPlan in its description instead of linking to it.
- **Q9** The switch is removed.
- **Q10** Mobile and narrow screens get the static soldier.
- **Q11** Photos (§8).
- **Q12** Consent confirmed.
- **Q13** Native CSS.
- **Q15** Moodboard supplied.

**Other decisions (§2):** orgs stay out of the Now line, the look is painted, and the soldier is one
continuous figure.

**Open.** Each has a default the build uses if it isn't answered:
- **Q1** Wall names. *Default:* the section names, carved in.
- **Q2** Wall order. *Default:* Experience → Projects & Research → Organizations.
- **Q4** Rove Miles title and role. *Default:* as in §5.2.
- **Q14** Hero. *Default:* unchanged except for the new order of the Now line.
- **Q16** Inscription font. *Default:* Cinzel 600.
- **Q17** Should the Beli slides be public? *Default:* not linked.
