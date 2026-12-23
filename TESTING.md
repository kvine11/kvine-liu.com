# Testing

100% test coverage is the key to great vibe coding. Tests let you move fast, trust your instincts, and ship with confidence — without them, vibe coding is just yolo coding. With tests, it's a superpower.

## Stack

- **Vitest 5.0.0** is the runner. It reads `vite.config.js`, so tests go through the same React transform as `npm run dev`.
- **React Testing Library 16.3.3** renders components and queries them the way a visitor would: by role, accessible name, and text.
- **jsdom 30.0.1** is the browser environment.
- **@testing-library/jest-dom 7.0.1** adds DOM matchers, loaded once in `test/setup.js`.

## Running

- `npm test` runs the suite once. CI runs it, then `npm run build` (`.github/workflows/test.yml`).
- `npx vitest` runs it in watch mode.

## Layers

- **Unit:** one component's behavior, with props built inside the test. See `test/ProjectEntry.test.jsx` and `test/years.test.jsx`.
- **Integration:** a composed section rendered with fixture data mocked in for `src/data/site.js`. See `test/Descent.test.jsx` (fixture in `test/fixtures/bands.js`). Mock the data module so a test pins a rule (numbering, link shapes) rather than today's copy.
- **Page:** `test/App.test.jsx` renders the whole page with the real data and checks that every entry and moment is in the DOM on first render, and that every nav link lands on a section.
- **Data and scripts (node environment):** files that start with `// @vitest-environment node`. `test/site-data.test.jsx` checks the real `site.js`, `photos.json` and the generated WebPs against each other (alt text, both widths, no metadata, no orphans, nothing from `photos/` or `docs/moodboard/` served). `test/photos.test.jsx` runs `scripts/photos.mjs`'s `run()` on fixtures generated into a temp directory.
- **Smoke:** `npm run build` has to succeed. CI runs it after `npm test`. There is no server to smoke-test.
- **E2E:** none. Visual and interaction checks run through `/design-review` and `/qa` against `npm run dev`.

## Conventions

- Tests live in `test/` and import from `../src/...`. Component tests are named `<Component>.test.jsx`; data and script tests are named after what they check (`site-data`, `photos`). Every test file ends in `.test.jsx`, because that's the include glob in `vite.config.js`.
- Import `describe`, `it`, `expect` and `vi` from `vitest` explicitly. Globals are off.
- Call `cleanup` in `afterEach`, and reset anything a test put on `document`. Script tests clean up their temp directory.
- Query by role and accessible name first and by text second. Never query by class name: classes are design, and a design change shouldn't break a test.
- Test what the page promises (which entry shape gets which links, how entries are numbered, what the Now line names), not how it's styled.
