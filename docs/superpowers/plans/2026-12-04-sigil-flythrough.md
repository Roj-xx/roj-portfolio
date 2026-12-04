# Sigil Flythrough Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the purple crystal-galaxy look and the gamepad with a personal monogram sigil used by every 3D object, and add scroll-scrubbed reveals (ink route line, card tilt-in, drawn underlines, stop wipe, loader, closing signature).

**Architecture:** One data file defines the sigil (2D polyline). Geometry helpers derive the hero shards, the Core's stages, and small facets for debris/nav/relics from it. A pure `reveal.ts` turns the camera path parameter `shared.c` into progress values; the ink line (in-scene) and panel reveals (DOM, via a CSS variable written by `PanelDriver`) both read it. No new dependencies.

**Tech Stack:** React 19, three, @react-three/fiber, Vitest, Playwright, plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-04-sigil-flythrough-design.md` (also read `2026-11-28-flythrough-design.md`: route, scroll driver, panels, a11y and quality tiers stay).

## Global Constraints

- No new dependencies. 3D (three/R3F/world code) stays out of the initial JS chunk; `npm run test:bundle` must still pass.
- No gaming imagery or controller parts. No purple, neon or crystal-galaxy look. Palette: warm ink and paper, one copper accent.
- The camera and text never follow the cursor; no abrupt speed changes; nothing spins or shakes; flicker stays within the existing luminance limits.
- Reveals are driven by scroll progress (`shared.c`), never timers, except the stop wipe (700 ms) and the loader.
- `prefers-reduced-motion`: no wipe, no tilt, no travel; ink line and underlines fully drawn; reveals instant.
- Lite tier (`tier !== 'full'`): ink line is a plain `Line` (no tube), no wipe blur, fewer facets.
- Existing theme toggle (dark/light worlds) stays. No per-stop palette flip.
- Flat page fallback still carries all content. Content stays placeholder; `npm run build` stays gated on TBD (use `npm run build:dev` for previews).
- Never copy ordix.org assets, palette, illustrations or copy.
- Commit after each task. Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Scrolling backwards: the ink line retracts and panels un-reveal; both are pure functions of `c`. (Task 4, Task 5)
- Deep link to `#contact` or any stop on load: ink line already drawn to that stop and no wipe plays on first paint. (Task 6)
- Rapid stop changes (keys 1-4 mashed): wipes restart, never stack or leave an overlay stuck. (Task 6)
- Reduced motion: everything visible and complete, no wipe element left blocking clicks. (Task 5, Task 6)
- Lite tier and WebGL context loss: ink line cheap, flat page still shows the sigil in the header and all content. (Task 4, Task 8)

---

## File Structure

- Create `src/flight/scene/sigil.ts`: sigil data and geometry (`SIGIL_PATH`, `makeSigil`, `makeFacet`, `sigilStages`).
- Rename `src/flight/scene/gamepad.ts` → `shards.ts` (keep `makeShards`, `writeShards`, `Shards`; drop `makeGamepad`).
- Modify `forms.ts`, `HeroShards.tsx`, `Hero3D.tsx`, `Debris.tsx`, `Relics.tsx`, `World.tsx`, `Core.tsx` (only if form wiring needs it), `palette.ts`, `FlightScene.tsx`.
- Create `src/flight/reveal.ts` (pure progress helpers), `src/flight/scene/InkRoute.tsx`, `src/flight/Wipe.tsx`, `src/flight/Loader.tsx`, `src/flight/Underline.tsx`, `src/flight/Signature.tsx`.
- Modify `PanelDriver.tsx`, `Panel.tsx`, panels, `Flight.tsx`, `heroText.ts`, `index.html`, `src/index.css` / the flight stylesheet, `FlatPage.tsx`, favicon.
- Tests live in `tests/unit` (`flight-*.test.ts`) and `tests/e2e`.

---

### Task 1: Ink-and-copper palette

**Files:**
- Modify: `src/flight/palette.ts`, any hard-coded purple in `src/**/*.{ts,tsx,css}` and `index.html` (grep for `#5836c9|#b7a0ff|#8a70ff|#6f60a8|#d4c4ff|#9a86e0`)
- Test: `tests/unit/flight-palette.test.ts`

**Interfaces:**
- Produces: `WorldPalette` keeps every existing key and gains `ink: string` (route line and signature colour). `palette(theme)` and `mixPalette` unchanged in signature. Dark: charcoal ink bg `#14110e`, copper accent `#d9772b`, text `#efe7da`. Light: paper bg `#efe8dc`, ink-brown objects `#2a1f17`, copper `#b4561a`.

- [ ] **Step 1: Write failing test** in `flight-palette.test.ts`: for both themes, `palette(t).ink` matches `/^#[0-9a-f]{6}$/i`; no palette string value (walk recursively) equals any banned purple above; `mixPalette(dark, light, 0.5).ink` is a valid hex between the two.
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-palette.test.ts` → FAIL (`ink` undefined, purples present).
- [ ] **Step 3: Implement** the new `DARK` and `LIGHT` palettes (all keys), choosing colours from the spec's Look section; replace purple CSS custom properties and `index.html` static colours to match.
- [ ] **Step 4: Run** `npx vitest run` → PASS (contrast tests in `tests/e2e/contrast.spec.ts` run later in Task 9).
- [ ] **Step 5: Commit** `feat: ink and copper palette`.

### Task 2: The sigil and the hero shards

**Files:**
- Create: `src/flight/sigilData.ts` (2D data only, NO three import, so DOM code can use it without pulling three into the initial chunk), `src/flight/scene/sigil.ts` (geometry, imports the data)
- Rename: `src/flight/scene/gamepad.ts` → `src/flight/scene/shards.ts`; update `HeroShards.tsx` import
- Rename test: `tests/unit/flight-gamepad.test.ts` → `tests/unit/flight-shards.test.ts`
- Test: `tests/unit/flight-sigil.test.ts`

**Interfaces:**
- Produces in `sigilData.ts`: `SIGIL_PATH`, `SIGIL_LETTERS` (below) and `sigilSvgPath(): string` (an SVG `d` string tracing the cross then the letters R, O, J, X, for Signature and the flat-page header). `sigil.ts` imports and re-uses them and produces:
  - `SIGIL_PATH: ReadonlyArray<readonly [number, number]>`: ordered polyline of the cross outline (flared faceted arm ends of our own, not a band's shapes), centred on the origin, within ±2 on both axes; plus `SIGIL_LETTERS: Record<'R'|'O'|'J'|'X', ReadonlyArray<readonly [number, number]>>`, four chunky letter outlines placed one per quadrant (R top-left, O top-right, J bottom-left, X bottom-right), in our own faceted letterforms, never a band's font.
  - `makeSigil(depth = 0.5): BufferGeometry[]`: non-indexed extruded, faceted parts (several parts so shards read as pieces), centred, front facing +z, under 400 triangles in total.
  - `makeFacet(): BufferGeometry`: one small non-indexed triangular prism (cut from the sigil's facet style) for debris/nav/relics.
  - `SIGIL_STROKE: Vector3[]` is not needed here; the ink line uses `SIGIL_PATH` in Task 7.
- Consumes: `makeShards(parts)`, `writeShards(shards, out, asm)` unchanged in `shards.ts`.

- [ ] **Step 1: Write failing tests** `flight-sigil.test.ts`: `SIGIL_PATH.length >= 12` and every |coord| ≤ 2; total triangle count of `makeSigil()` is between 40 and 400; bounding box of all parts is centred within 0.1 of the origin; `makeFacet().attributes.position.count` is a multiple of 3. Update `flight-shards.test.ts` to import from `shards` and build shards from `makeSigil()` instead of `makeGamepad()` (keep its existing assertions).
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-sigil.test.ts tests/unit/flight-shards.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** `sigil.ts` (extrude `Shape` from `SIGIL_PATH` thickened to a stroke, `ExtrudeGeometry` with `bevelSegments: 1`, `toNonIndexed()`, split into parts by stroke segment groups). Move the shard code into `shards.ts` without behaviour change and delete `makeGamepad`. In `HeroShards.tsx` use `makeShards(makeSigil())`; update the doc comment.
- [ ] **Step 4: Run** the two test files → PASS; `npx tsc -b` clean.
- [ ] **Step 5: Commit** `feat: sigil monogram replaces the gamepad`.

### Task 3: Core becomes the sigil, stage by stage

**Files:**
- Modify: `src/flight/scene/forms.ts` (and `Core.tsx` only if it needs more than the unchanged `makeForms`/`FORM_OF` contract)
- Test: `tests/unit/flight-forms.test.ts`

**Interfaces:**
- Consumes: `makeSigil(depth)`, `SIGIL_PATH` from Task 2.
- Produces: `makeForms(): { geos: BufferGeometry[]; edges: BufferGeometry[] }` still returns exactly 4 entries, now merged sigil stages: 0 thin outline (depth 0.15), 1 extruded (0.5), 2 deeper and bevelled (0.8), 3 full (1.1, finest facets). `FORM_OF = [0, 0, 1, 2, 3]` unchanged.

- [ ] **Step 1: Update failing test**: `geos.length === 4 === edges.length`; every geo has position count > 0 and a multiple of 3; bounding-box depth (z extent) strictly increases from stage 0 to stage 3; `FORM_OF` has 5 entries each in 0..3.
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-forms.test.ts` → FAIL.
- [ ] **Step 3: Implement** with `mergeGeometries` from `three/examples/jsm/utils/BufferGeometryUtils.js` (already part of three) over `makeSigil(depth)` parts. Remove the rock/crystal/icosahedron code.
- [ ] **Step 4: Run** `npx vitest run` → PASS; load the dev server and confirm the Core at each stop is the sigil (screenshot hero, Projects, Contact).
- [ ] **Step 5: Commit** `feat: Core stages are the sigil`.

### Task 4: Every other object is a sigil facet

**Files:**
- Modify: `Debris.tsx`, `Hero3D.tsx` (belt and nav crystals), `Relics.tsx`, `World.tsx`, `FlightScene.tsx` (pass `lite` to `World`)
- Test: `tests/unit/flight-world.test.ts` (new)

**Interfaces:**
- Consumes: `makeFacet()` from Task 2; `palette` keys from Task 1.
- Produces in `World.tsx`: exported pure `worldItems(): { gates: {p: number[]; q: number[]}[]; motes: Float32Array }` used by the component (so it is testable without WebGL). Gates stay as thin rings along the route; the 12 wireframe spheres are removed; the star field becomes ~600 small copper "motes" (lite: 250) tinted `pal.star`.

- [ ] **Step 1: Write failing test** `flight-world.test.ts`: `worldItems().gates.length === 7`; `motes.length === 600 * 3`; no export named for wire spheres (`monos` undefined in the returned object).
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-world.test.ts` → FAIL.
- [ ] **Step 3: Implement**: swap `octahedronGeometry` for `makeFacet()` (memoised via `useMemo`) in debris, belt, nav crystals and relics, keeping scales, colours from the palette, click handlers and `hover` as they are; extract `worldItems`; delete the wire-sphere group; lite tier passes a smaller mote count via a prop `lite`.
- [ ] **Step 4: Run** `npx vitest run` → PASS; check the browser: debris, nav markers and relics are prisms, no spheres, no stars.
- [ ] **Step 5: Commit** `feat: debris, nav and relics are sigil facets`.

### Task 5: Reveal helpers and panel reveals

**Files:**
- Create: `src/flight/reveal.ts`, `src/flight/Underline.tsx`
- Modify: `PanelDriver.tsx` (write `--rv` per panel), `Panel.tsx`, the four panels (`OriginPanel`, `ProjectsPanel`, `ExperiencePanel`, `ContactPanel`), flight stylesheet
- Test: `tests/unit/flight-reveal.test.ts`

**Interfaces:**
- Produces in `reveal.ts` (pure, no three import):
  - `windowT(v: number, from: number, to: number): number`: clamp((v-from)/(to-from), 0, 1); `to <= from` returns `v >= from ? 1 : 0`.
  - `panelReveal(dz: number, gap: number): number`: 0 when the panel is ≥ 22 units ahead, 1 when parked (`dz ≤ gap + 1`), smoothstep between. `reveal.ts` must not import `route.ts` or three; `PanelDriver` passes `CAM_GAP` as `gap`.
  - `reducedMotion(): boolean`: `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- `Underline`: `<Underline>word</Underline>` renders the word with an inline SVG hand-drawn stroke under it, `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset: calc(1 - var(--rv, 1))`.
- `PanelDriver` sets `el.style.setProperty('--rv', panelReveal(dz).toFixed(3))` each frame (always `1` under reduced motion).
- CSS: each `.rv` child rises by `calc(var(--i, 0) * 70ms equivalent)` as a function of `--rv` (use `clamp()` math on `--rv` and `--i`, not transitions); `.card` starts at `rotate(12deg) translateY(40px)` and reaches 0 at `--rv: 1`, alternating sign by `:nth-child(even)`; the heading stays at full opacity (pinned) while cards come in.

- [ ] **Step 1: Write failing tests**: `windowT(5,0,10) === 0.5`, `windowT(-1,0,10) === 0`, `windowT(11,0,10) === 1`, `windowT(3,5,5) === 0`; `panelReveal(30, CAM_GAP) === 0`, `panelReveal(CAM_GAP, CAM_GAP) === 1`, monotonic non-increasing in `dz` over 0..40 samples; under a mocked reduced-motion `matchMedia`, `reducedMotion()` is true. (Review Focus: backwards scroll is the same pure function.)
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-reveal.test.ts` → FAIL.
- [ ] **Step 3: Implement** the helpers, `Underline`, the `--rv` write and the CSS; add one `<Underline>` on a key word in each panel heading or kicker (author's choice of word, content-neutral).
- [ ] **Step 4: Run** `npx vitest run` → PASS. In the browser: scroll to Projects, confirm cards straighten as the camera arrives and the underline draws; scroll back and confirm they un-reveal; enable reduced motion in devtools and confirm everything is fully shown.
- [ ] **Step 5: Commit** `feat: scroll-scrubbed panel reveals and drawn underlines`.

### Task 6: Stop wipe and loader

**Files:**
- Create: `src/flight/Wipe.tsx`, `src/flight/Loader.tsx`
- Modify: `Flight.tsx` (mount both), flight stylesheet
- Test: `tests/unit/flight-wipe.test.tsx`

**Interfaces:**
- Consumes: `useFlightUI().stop`, `reducedMotion()`.
- Produces: `<Wipe />`: fixed full-screen SVG overlay with a copper shape that sweeps across for 700 ms whenever `stop` changes; `pointer-events: none` always; does nothing on the first render (deep links) and when `reducedMotion()`; a new stop change while playing restarts the animation (key change), never stacking. `<Loader ready={boolean} />`: shows a percentage that eases toward 90 over time and jumps to 100 when `ready`, then unmounts after a 400 ms fade; under reduced motion shows no counter animation (just unmounts on ready).

- [ ] **Step 1: Write failing tests** (Testing Library): rendering `<Wipe />` and then `setUI({ stop: 2 })` adds one element with `data-wipe="play"`; changing stop twice quickly leaves exactly one `[data-wipe]` element; first render has none; with mocked reduced motion no `[data-wipe="play"]` ever appears; the overlay has `pointer-events: none`. `<Loader ready={false}/>` text matches `/^\d{1,2}%$/`; rerender with `ready` shows `100%`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-wipe.test.tsx` → FAIL.
- [ ] **Step 3: Implement** both; keyframes in CSS; the wipe shape is an SVG path morphing between two `d` values (CSS `d: path()` or a transform sweep; builder's choice, skip blur on lite).
- [ ] **Step 4: Run** `npx vitest run` → PASS; manually mash keys 1-4 and confirm no stuck overlay and text stays readable after the sweep.
- [ ] **Step 5: Commit** `feat: stop wipe and percentage loader`.

### Task 7: The ink route

**Files:**
- Create: `src/flight/scene/InkRoute.tsx`
- Modify: `route.ts` (add `routePoints`, `inkDraw`), `FlightScene.tsx` (mount `<InkRoute pal lite />` inside `Themed`)
- Test: extend `tests/unit/flight-route.test.ts`

**Interfaces:**
- Produces in `route.ts`:
  - `routePoints(n: number): Vector3[]`: `n` evenly spaced points along `pathAt` from `c = 0` to `c = LAST` (n ≥ 2).
  - `inkDraw(c: number, n: number): number`: number of points (integer 0..n) to show for path parameter `c`; `0` for `c <= 0`, `n` for `c >= LAST`, monotonic non-decreasing.
- `InkRoute({ pal, lite })`: a `TubeGeometry` (full) or `Line` (lite) over `routePoints(240)` with `setDrawRange` driven by `inkDraw(shared.c, n)` each frame; material colour `pal.ink`; radius grows from 0.02 to 0.12 along the path (full tier, via a per-vertex scale or a tapered custom tube). Under reduced motion the draw range is always full.

- [ ] **Step 1: Write failing tests**: `routePoints(50).length === 50` and its first and last points equal `pathAt(0)` and `pathAt(LAST)` within 1e-6; `inkDraw(-1, 100) === 0`, `inkDraw(0, 100) === 0`, `inkDraw(LAST, 100) === 100`, `inkDraw(LAST + 1, 100) === 100`; for 40 samples of `c` over `[-1, LAST+1]` the output never decreases (and re-evaluating the same `c` gives the same value, i.e. scroll-back retracts).
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-route.test.ts` → FAIL.
- [ ] **Step 3: Implement** the route helpers and `InkRoute`; deep link starts with the correct draw range because it reads `shared.c` (already set by `Rig`'s deep-link warp) and never animates from zero on its own.
- [ ] **Step 4: Run** `npx vitest run` → PASS; browser: the copper line extends ahead of the camera as you scroll and retracts on the way back; confirm the lite tier (`?` the project's static-forced-flight flag, see `quality.ts`) uses the thin line.
- [ ] **Step 5: Commit** `feat: scroll-drawn ink route`.

### Task 8: Closing signature, flat-page sigil and copy

**Files:**
- Create: `src/flight/Signature.tsx`
- Modify: `ContactPanel.tsx`, `FlatPage.tsx` (header sigil as inline SVG from `SIGIL_PATH`), `heroText.ts` and `index.html` (matching static hero), favicon file
- Test: `tests/unit/static-hero.test.ts` (existing, update), `tests/unit/flight-signature.test.tsx`

**Interfaces:**
- Consumes: `SIGIL_PATH`, `panelReveal`, the panel's `--rv`.
- Produces: `<Signature />` (imports only `sigilData.ts`, never `scene/sigil.ts`): inline SVG that draws the sigil stroke from `--rv` (stroke-dashoffset), `aria-hidden`, drawing the cross then the four letters in order R, O, J, X, plus the text "Roj" in the display font beneath it; rendered at the end of the Contact panel. Hero copy (my call, Roj may change): kicker `One stroke`, title `Touch the mark.`, hint unchanged. `HERO_TEXT` and the static markup in `index.html` must stay identical (the existing test asserts this).

- [ ] **Step 1: Write failing tests**: `Signature` and the flat-page header sigil import only `sigilData.ts` (`npm run test:bundle` must still pass); `Signature` renders an `svg[aria-hidden="true"]` with a `path` whose `d` starts with `M` and a text node `Roj`; `static-hero.test.ts` keeps asserting `index.html` contains `HERO_TEXT.title` and `HERO_TEXT.kicker` (update expected values only through `HERO_TEXT`).
- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-signature.test.tsx tests/unit/static-hero.test.ts` → FAIL.
- [ ] **Step 3: Implement**: `Signature`, header sigil in the flat page, new copy in both places, favicon redrawn as the monogram.
- [ ] **Step 4: Run** `npx vitest run` → PASS.
- [ ] **Step 5: Commit** `feat: closing signature, flat-page sigil, new hero copy`.

### Task 9: Cleanup, e2e and whole-branch verification

**Files:**
- Modify: `tests/e2e/*.spec.ts` where they assert old copy, colours or crystal specifics (`core.spec.ts`, `flight.spec.ts`, `contrast.spec.ts`, `flight-theme.spec.ts`)
- Delete: any leftover gamepad/crystal code found by `grep -rn "gamepad\|Gamepad\|octahedron" src tests`

**Interfaces:** none new.

- [ ] **Step 1: Run** `npm run lint`, `npx tsc -b`, `npx vitest run` → all PASS; fix any leftovers.
- [ ] **Step 2: Run** `npm run test:bundle` → PASS (3D still out of the initial chunk).
- [ ] **Step 3: Run** `npx playwright test` → PASS; update expectations for the new copy and palette; contrast spec must pass in both themes.
- [ ] **Step 4: Browser check** (dev server on port 3333): hero forge, each stop's Core stage, ink line forward and back, card tilt-in, wipe, loader, Contact signature, dark and light themes, phone-size viewport, reduced motion. Capture screenshots for Roj.
- [ ] **Step 5: Commit** `chore: remove crystal and gamepad leftovers; update e2e`.

---

### Task 10: Flat-page Core and loading silhouette become the sigil (added mid-run; run it BEFORE Task 9)

Why (controller ruling): Roj asked for every 3D object in every scene to fit the page. The flat fallback page (`src/core/CoreScene.tsx`, the 3D Core on the flat page) and the static loading silhouette (`src/core/Silhouette.tsx`, also shown by flight while the 3D chunk loads) still draw the old purple crystal Core.

**Files:**
- Modify: `src/core/Silhouette.tsx` (entry chunk: NO three import; may import `src/flight/sigilData.ts`), `src/core/CoreScene.tsx` (lazy chunk; may import `src/flight/scene/sigil.ts`), `src/easterEggs.ts` (console colour only), tests that reference the changed exports.
- Test: `tests/unit/static-hero.test.ts` and any existing silhouette/core tests; add `tests/unit/core-sigil.test.ts` if there is a pure function to test.

**Interfaces:**
- Consumes: `sigilCrossD()`, `sigilLettersD()`, `LETTER_HALF` from `sigilData.ts`; `makeSigil(depth)` from `scene/sigil.ts`; `corePlacement(w, h)` and `POSE` stay as they are.
- Produces: `Silhouette` keeps its props and `corePlacement` signature; it draws the sigil (cross outline filled in copper `var(--accent)` or the existing core colour variable, letters stroked) instead of the icosahedron. `CoreScene` keeps its chapter-driven animation (`coreStateAt`), click Easter egg and props, but renders `mergeGeometries(makeSigil(depth))` per chapter stage instead of rough stone / crystal forms, in the ink-and-copper palette (replace every violet-tinted hex such as `#ece6ff`, `#b3a0f0`, `#a796e8`, `#c9bbff`, `#d2c6ff`, `#0e0c15`, `#9a9cb8` with warm ink/paper/copper equivalents; copper accent `#d9772b` dark / `#b4561a` light).

- [ ] **Step 1:** grep every consumer of `ICO_FACES`, `ROUGH_CORNERS`, `POSE` and `Silhouette`; list them in the report; remove exports that become unused.
- [ ] **Step 2: Write failing tests** for whatever is pure (e.g. a `sigilSilhouette` helper or the `Silhouette` render: renders an `svg` with one `path` that contains the cross outline and the four letter subpaths, and no `<polygon>` icosahedron faces).
- [ ] **Step 3: Implement** the Silhouette and CoreScene changes; keep the entry chunk free of three (`npm run test:bundle` must pass) and keep the quiet-gate / mount behaviour untouched.
- [ ] **Step 4: Verify** `npx vitest run`, `npx tsc -b`, `npm run test:bundle`, and in the browser the flat page (`?mode=flat`) at the hero and each chapter plus the flight loading state; screenshots viewed; no console errors.
- [ ] **Step 5: Commit** `feat: flat-page Core and loading silhouette are the sigil`.

### Task 11: Sigil favicon and a boot splash for slow devices (added at Roj's request; run after Task 10, BEFORE Task 9)

Roj's words: "change the favicon to the sigil, then add a loading animation before the hero in case some devices load too slow".

**Files:**
- Modify: `public/favicon.svg` (Task 8 already redrew it as the copper cross alone; make it the full sigil if the letters stay legible at 16-32 px, otherwise keep the cross and say why), `index.html` (inline critical CSS and markup for the splash, plus a tiny inline script), `src/main.tsx` or the place that mounts the app (to dismiss the splash), `src/flight/flight.css` or `src/index.css` only if needed.
- Test: `tests/unit/boot-splash.test.ts` (new), `tests/unit/static-hero.test.ts` must keep passing.

**Interfaces:**
- Produces: a `#boot` element in `index.html`: fixed, full-screen, charcoal/paper background (follows the theme the page already resolves before paint; check how `index.html` sets the theme to avoid a flash), the sigil (inline SVG using the SAME paths as `sigilCrossD()` and `sigilLettersD()` from `src/flight/sigilData.ts`, pasted as static strings and guarded by a unit test that the HTML contains exactly those strings) drawing itself in a loop with CSS `stroke-dashoffset` (use `pathLength="1"`, no `vector-effect`), plus a small "Loading" label. It must be CSS-only and appear only if the page is slow: `opacity: 0` with a ~400 ms `animation-delay` fade-in, so fast devices never see it. It is removed (class toggled, then the node deleted after its fade) as soon as the app has mounted its hero (the React hero copy is in the DOM), via a small exported `dismissBoot()` called from the app entry. `aria-hidden="true"`, `pointer-events: none` once dismissing, never blocks keyboard focus or the skip link; under `prefers-reduced-motion` the sigil is static (fully drawn, no loop); with JS disabled the splash must not appear (use `<noscript><style>#boot{display:none}</style></noscript>`) so the static content stays readable. It must NOT delay LCP: the static hero text stays in the HTML and paints first (the splash sits visually over it only after the 400 ms delay, and the hero title remains the LCP element), and no new network request is added (all inline). If the app mount fails or takes more than 10 s, the splash must still go away (a fail-safe timeout in the inline script) so the page is never stuck behind it.
- Consumes: `dismissBoot()` is exported from a new `src/boot.ts` (no three import), called once from the app entry after the first render commits.

- [ ] **Step 1: Write failing tests** (`tests/unit/boot-splash.test.ts`): `index.html` contains `id="boot"`, `aria-hidden="true"`, the exact `sigilCrossD()` and `sigilLettersD()` strings, a `prefers-reduced-motion` rule, and a `<noscript>` rule hiding it; `dismissBoot()` removes `#boot` from a jsdom document (use fake timers for the fade) and is a no-op when the element is missing; calling it twice is safe.
- [ ] **Step 2: Run** `npx vitest run tests/unit/boot-splash.test.ts` → FAIL.
- [ ] **Step 3: Implement** the splash, `src/boot.ts`, the call from the entry, the fail-safe timeout, and the favicon.
- [ ] **Step 4: Verify** `npx vitest run`, `npx tsc -b`, `npm run test:bundle`; in the browser throttle the network/CPU (Playwright or devtools protocol: Slow 3G + 6x CPU if available) and confirm the splash appears after ~400 ms, loops, and disappears when the hero is in; confirm a fast load never shows it; confirm `/favicon.svg` looks right at 16, 32 and 64 px (render it on a blank page at those sizes and LOOK); no console errors.
- [ ] **Step 5: Commit** `feat: sigil favicon and slow-device boot splash`.

## Self-review notes

- Spec coverage: sigil (T2), hero (T2), Core stages (T3), debris/nav/relics/gates/stars (T4), palette (T1), ink route (T7), panel text/cards/underlines (T5), wipe and loader (T6), signature and sign-off (T8), flat-page sigil (T8), reduced motion/lite (T5-T7), cleanup (T9).
- Surprise item (signature at Contact) is T8; the ink line "closing into the signature" is realised by the Contact signature drawing from `--rv` as the route line completes at `c = LAST`.
- Open for the builder (also in spec §8): exact `SIGIL_PATH` points, wipe shape, per-panel underline word.
