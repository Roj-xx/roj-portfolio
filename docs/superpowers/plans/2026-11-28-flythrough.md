# Fly-through Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the vertical chapter scroll with the approved fly-through: a curving camera flight through a 3D world where chapter panels float, the Core changes form per stop, a nameless hero with orbiting nav crystals, story + click interactions, and a daylight world — while the existing flat v1 page becomes the fallback.

**Architecture:** `App` picks a mode. **Flat** = today's v1 page (reduced motion, no WebGL, lost context, 8 s timeout). **Flight** = a DOM layer in the entry chunk (hero copy, rail, chapter panels, HUD, inspect sheet — no three.js) plus a lazy `FlightScene` chunk (R3F canvas, route maths, world, Core, effects) that positions the DOM panels each frame through a shared registry. A tiny external store connects the two halves. Native scroll (Lenis) drives the path parameter.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind v4, three 0.187 + @react-three/fiber 9.8.2, Lenis, Vitest (jsdom), Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-11-28-flythrough-design.md` (amends `docs/superpowers/specs/2026-11-28-portfolio-design.md`).

**Reference implementation:** `spike/main.tsx` + `spike/index.html` hold the approved feel. Tasks below say "port from spike §Name" — copy that component/function's logic and values, then adapt it to the module boundaries and content model here. Spike values are the starting point (spec §10); do not retune unless a test or Roj requires it.

## Global Constraints

- Stops, in order: `0 hero, 1 origin, 2 projects, 3 experience, 4 contact`. Keys `1`–`4` fly to chapters, `0` to the hero. Rail labels use the plain names (Origin, Projects, Experience, Contact).
- Scroll is never hijacked; it is locked only while the inspect sheet is open. Lenis smoothing (off under reduced motion — flat mode anyway).
- The camera and panels never follow the pointer. Only debris parts around it. Panels never tilt; project cards hover-tilt at most ±6°.
- One Core material for every form; only the shape changes. No pulsing ripple rings on the Signal form.
- Hero first paint: kicker "Signal detected", title "Touch the Core.", hint "or scroll to begin · keys 1–4 jump" in static HTML; no name on the first screen. The name stays in `<title>`, meta tags and the Origin `<h1>`.
- Story names / log lines exactly as spec §3.5; shard names Grit, Craft, Trust, Resolve; toasts exactly as spec §3.6.
- Counts: debris 420 full / 120 lite; hero belt 80 / 45; wireframe spheres 12 (icosahedron detail 0).
- three.js, R3F and all world code stay out of the entry chunk (`tests/bundle` enforces).
- Flat fallback triggers: tier `static` or `none`, WebGL context lost, or scene not ready within 8000 ms. Flat page shows "Try the 3D version" (sets `sessionStorage.flight = '1'`, which forces flight for tier `static`).
- Flight URL hash tracks the current chapter with `history.replaceState` (`#origin` …; hero = no hash). Loading `/#projects` starts the flight at stop 2.
- Daylight world (spec §11): toggle switches the world palette with a ~0.6 s crossfade; additive blending only in dark.
- Touch targets ≥ 44 px. Cursor ring, card tilt and debris-parting are `(pointer: fine)` only.
- Contrast WCAG AA for all panel/HUD text in both themes.
- Do not commit `spike/` or `.playwright-mcp/`; Task 9 deletes them.

## Review Focus

1. **Resize / rotate mid-flight** — panels must refit (width cache reset, portrait switch) and never overflow the viewport. Test in Task 4.
2. **Keyboard user never lands on invisible content** — only the current stop's panel is focusable; others are `inert`. Test in Task 3.
3. **Inspect opened then a chapter key / wheel** — keys and scroll do nothing while the sheet is open; closing restores scroll and focus. Test in Task 6.
4. **WebGL context lost mid-session** — the page switches to flat at the same chapter, no blank screen. Test in Task 4.
5. **Deep link `/#experience` and reload** — flight starts at stop 3, rail marks Experience, panel 3 is active. Test in Task 3/4.

---

### Task 1: Content, story data, flight store, route maths

**Files:**
- Modify: `src/content.ts`, `src/content.check.ts`, `scripts/check-content.ts`
- Create: `src/flight/store.ts`, `src/flight/route.ts`, `src/flight/skills.ts`
- Test: `tests/unit/flight-store.test.ts`, `tests/unit/flight-route.test.ts`, `tests/unit/flight-skills.test.ts`, extend `tests/unit/content.test.ts`

**Interfaces:**
- Produces:
  - `content.story: { name: string; log: string }[]` (5 entries, index = stop) and `content.relics: [string, string, string, string]`.
  - `findUnknownStack(c: Content): string[]` in `content.check.ts` — `"projects.N.stack.M"` paths whose value (case-insensitive) is not in any `skills[].items`. `check-content.ts` fails the build on any.
  - `projectsUsing(skill: string, projects: Project[]): number[]` (indices, case-insensitive match on `stack`).
  - `store.ts` (no three import): `type FlightUI = { stop: number; inspect: number | null; skill: string | null; split: boolean; role: number; found: boolean[]; whole: boolean; toast: string | null; nav: number }`, `getUI()`, `setUI(p)`, `useFlightUI()`, `fx = { pulse, flash, gold, comet }`, `relicArrived: boolean[]`, `toast(msg)`, `resetFlightUI()` (tests), `panelEls: (HTMLElement|null)[]`, `navLabelEls: (HTMLButtonElement|null)[]`.
  - `route.ts` (three maths only): `STOPS`, `LAST = 4`, `CAM_GAP = 9`, `pathAt(c, pos, fwd)`, `targetC(p: number)` (takes scroll progress 0..1), `local(i, x, y, fwd)`, `right(d)`, `frameUp(d)`, `coreSpot(i, portrait)`, `panelSpot(chapter, portrait)`, `heroFit(portrait)`, `stopForProgress(p)`.

- [ ] **Step 1: Write failing tests**

```ts
// flight-route.test.ts
it('path passes through every stop facing its heading', () => {
  STOPS.forEach((s, i) => { const p = new Vector3(), f = new Vector3(); pathAt(i, p, f)
    expect(p.distanceTo(s.at)).toBeLessThan(1e-6); expect(f.dot(s.dir)).toBeGreaterThan(0.999) })
})
it('targetC eases: equal to stop index at stop progress, monotonic between', () => {
  expect(targetC(0)).toBe(0); expect(targetC(1)).toBe(LAST); expect(targetC(0.5)).toBeCloseTo(2)
  const xs = Array.from({ length: 101 }, (_, k) => targetC(k / 100)); xs.forEach((x, k) => k && expect(x).toBeGreaterThanOrEqual(xs[k - 1]))
})
it('warp-in segment starts 70 units behind the hero', () => { const p = new Vector3(), f = new Vector3(); pathAt(-1, p, f); expect(p.distanceTo(STOPS[0].at)).toBeCloseTo(70) })
it('stopForProgress rounds to nearest stop', () => { expect(stopForProgress(0.13)).toBe(1); expect(stopForProgress(0.1)).toBe(0) })
// flight-skills.test.ts
it('matches stack case-insensitively', () => expect(projectsUsing('react', [{ stack: ['React'] }, { stack: ['Unity'] }] as Project[])).toEqual([0]))
// content.test.ts
it('flags stack entries missing from skills', () => expect(findUnknownStack(withStack(['Reactt']))).toEqual(['projects.0.stack.0']))
it('story has 5 entries matching spec §3.5 names', () => expect(content.story.map((s) => s.name)).toEqual(['The Core', 'The Spark', 'The Forge', 'The Guild', 'The Signal']))
// flight-store.test.ts
it('setUI notifies subscribers and merges', ...); it('toast clears after 3200 ms', ...) // fake timers
```

- [ ] **Step 2: Run** `npx vitest run tests/unit/flight-*.test.ts tests/unit/content.test.ts` — expect FAIL (modules missing).
- [ ] **Step 3: Implement.** Port route maths from spike (§STOPS, curves, pathAt, targetC, local, coreSpot, panelSpot, heroFit) but make `portrait` a parameter, not a global read. Add story/relics to `content.ts` with the spec's text. Store ported from spike §Tiny store.
- [ ] **Step 4: Run** the same tests + `npx vitest run` — all PASS. `npx tsx scripts/check-content.ts` still fails only on TBD (expected).
- [ ] **Step 5: Commit** `feat(flight): story content, flight store and route maths`

### Task 2: Mode switch, shared hero first paint, test projects

**Files:**
- Create: `src/flight/mode.ts`, `src/flight/HeroCopy.tsx`
- Modify: `src/App.tsx` (extract today's body to `src/FlatPage.tsx` unchanged + `HeroCopy` on top + "Try the 3D version" link), `index.html` (static first paint = HeroCopy markup + empty rail placeholder; keep inline theme script), `playwright.config.ts`, `tests/unit/static-hero.test.ts`
- Test: `tests/unit/flight-mode.test.tsx`, `tests/e2e/fallback.spec.ts`

**Interfaces:**
- Consumes: `useQualityTier()` from `src/quality.ts`.
- Produces: `useFlightMode(): { mode: 'flight' | 'flat'; tier: QualityTier; fail(): void; ready(): void }` — flight when tier is `full`/`lite`, or `static` with `sessionStorage.flight === '1'`; flips to flat on `fail()` or if `ready()` isn't called within 8000 ms. `HeroCopy` renders the exact static markup (data-hero attributes kept for `heroSync`).

- [ ] **Step 1: Failing tests** — `flight-mode.test.tsx`: `'none' → flat`; `'static' → flat`; `'static' + sessionStorage flight=1 → flight`; `'full' → flight, then flat after 8000 ms without ready()` (fake timers); `fail() → flat`. `static-hero.test.ts`: React `HeroCopy` markup equals the `index.html` static block. `fallback.spec.ts` (project `chromium`, WebGL disabled): page shows "Touch the Core.", the v1 chapters, and a "Try the 3D version" link.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** `App` renders `<FlatPage/>` or `<Flight/>` (Task 3 creates `Flight`; until then a stub that renders HeroCopy). Playwright: keep `chromium` (WebGL off → flat; existing specs keep passing on the flat page) and `core`; add project `flight` (`testMatch: /flight.*\.spec/`, WebGL on, `reducedMotion: 'no-preference'`).
- [ ] **Step 4: Run** `npx vitest run` and `npx playwright test --project=chromium` — PASS (existing flat specs adjusted only where the hero section now sits above Origin).
- [ ] **Step 5: Commit** `feat(flight): mode switch and shared hero first paint`

### Task 3: Flight DOM layer (no 3D yet)

**Files:**
- Create: `src/flight/Flight.tsx`, `src/flight/scrollDriver.ts`, `src/flight/Rail.tsx`, `src/flight/Hud.tsx`, `src/flight/panels/{Panel,OriginPanel,ProjectsPanel,ExperiencePanel,ContactPanel}.tsx`, `src/flight/flight.css`
- Test: `tests/unit/flight-scroll.test.ts`, `tests/unit/flight-panels.test.tsx`

**Interfaces:**
- Consumes: store (Task 1), `content`, `ThemeToggle`, `useTheme`.
- Produces: `initFlightScroll(): () => void` (Lenis, spacer height 880vh, chapter sync → `setUI({ stop })`, hash `replaceState`, initial hash → immediate scroll), `goToStop(k: number)`, `lockScroll(on: boolean)`, `onFlightKey(e)` (0–4; ignored while `inspect != null` or in inputs; reuse `chapterForKey` modifier/target rules). `<Flight/>` renders: spacer, `#stage` host (empty until Task 4), HeroCopy, Rail (4 chapters + Resume link + ThemeToggle), panels in DOM order, Hud (typed log `LOG 0{stop}`, relic diamonds, toast), cursor ring host.
- Panels: `Panel` registers its element in `panelEls[chapter]`, starts `visibility:hidden`, and is `inert` + `aria-hidden` unless `getUI().stop === chapter + 1`. OriginPanel: name `<h1>`, fullName, headline, about, a collapsible "How I build" (`<details>`), skill chips. ProjectsPanel: one card button per project (4–6; 3-col grid ≥ 5 → 2 rows). ExperiencePanel: role buttons. ContactPanel: Resume / Email / GitHub / LinkedIn. Kicker text `"{numeral} · {story name} · {label}"`.

- [ ] **Step 1: Failing tests** — `onFlightKey` maps 1→1, 0→0, ignores while inspect open and with ctrl/meta/alt; chapter sync sets `stop` and `replaceState('#projects')` at progress 0.5; hero stop clears the hash. Panels: only the current stop's panel lacks `inert`; Tab order hits rail then the active panel only (Review Focus 2); Origin `<h1>` is "Roj".
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**, porting styles from `spike/index.html` into `flight.css` (scoped under `.flight`), Hud/Rail logic from spike §Hud and the rail block.
- [ ] **Step 4: Run** unit tests — PASS.
- [ ] **Step 5: Commit** `feat(flight): DOM layer, rail, panels, HUD and scroll driver`

### Task 4: FlightScene — camera, world, debris, panel projector

**Files:**
- Create: `src/flight/scene/FlightScene.tsx` (lazy default export), `scene/Rig.tsx`, `scene/World.tsx`, `scene/Debris.tsx`, `scene/Effects.tsx` (glow texture, Sparks, Comet), `scene/PanelDriver.tsx`, `src/flight/palette.ts`
- Modify: `src/flight/Flight.tsx` (lazy-mount the scene into `#stage`, report `ready()` on first frame, `fail()` on context loss / error boundary), `tests/bundle/bundle.test.ts` (assert `FlightScene` chunk holds `WebGLRenderer`)
- Test: `tests/unit/flight-palette.test.ts`, `tests/e2e/flight.spec.ts`

**Interfaces:**
- Consumes: route, store, `panelEls`.
- Produces: `palette(theme): WorldPalette` — `{ bg, fog, star, gate, wire, debris: string[], core: { color, emissive, transmission }, edge, glow, gold, additive: boolean, panelText }`; dark values = spike's, light values = spec §11 (used in Task 8; Task 4 only wires dark). `spawnSparks(p, color?, power?)` exported from Effects for later tasks. Scene props `{ tier, theme, onReady, onLost }`; tier `lite` → counts 120 / dpr [1,1.5] / no antialias.

- [ ] **Step 1: Failing tests** — palette: both themes return all keys; dark `additive === true`, light `false`. `flight.spec.ts` (project `flight`): after load the scene reports ready (`[data-flight="ready"]`); pressing `2` sets hash `#projects`, the Projects panel becomes visible and non-inert within 6 s; `/#experience` loads at stop 3 (Review Focus 5); resizing 1440×900 → 390×844 keeps every visible panel's bounding box inside the viewport (Review Focus 1); `page.evaluate` loses the context via `WEBGL_lose_context` → flat page shown with `#experience` section in view (Review Focus 4).
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** by porting spike §Rig, §World (12 spheres, detail 0), §Debris (counts per tier), §Sparks, §Comet, §PanelDriver (with width cache reset on resize and portrait from `innerWidth/innerHeight < 0.8`). Reduce the Clock warning to a comment: R3F 9.8.2 creates it; no fix on our side.
- [ ] **Step 4: Run** unit, `npm run test:bundle`, `npx playwright test --project=flight` — PASS.
- [ ] **Step 5: Commit** `feat(flight): scene, camera route, world, debris and panel projector`

### Task 5: The Core forms and the 3D hero

**Files:**
- Create: `src/flight/scene/Core.tsx`, `src/flight/scene/Hero3D.tsx`, `src/flight/NavLabels.tsx`
- Modify: `FlightScene.tsx`, `Flight.tsx`
- Test: `tests/unit/flight-forms.test.ts`, extend `tests/e2e/flight.spec.ts`

**Interfaces:**
- Consumes: route `coreSpot`, `heroFit`, store `fx`, `navLabelEls`, Effects `spawnSparks`, palette.
- Produces: `FORM_OF = [0, 0, 1, 2, 3]`, `makeForms(): { geos: BufferGeometry[]; edges: BufferGeometry[] }` (rock = icosahedron(1.25,1) displaced 0.7–1.3 by position hash so shared vertices stay closed; crystal = octahedron scaled (0.85,1.8,0.85); guild = icosahedron(1.25,0); signal = icosahedron(1.3,1)). Exported `corePos: Vector3` (read by Relics and Comet). Hero click on Core → `goToStop(1)`; Experience click → toggle `split` (pulse only if ≤ 1 experience entry); shards = `min(experience.length, 6)`.

- [ ] **Step 1: Failing tests** — `makeForms`: rock geometry is closed (every position appears with identical displaced coordinates wherever it repeats), 4 geos + 4 edges; `FORM_OF.length === 5`. e2e: hero shows 4 nav labels as buttons, each at least 44×44 px; Tab reaches "I Origin" and Enter flies to stop 1; clicking the canvas centre at the hero reaches stop 1.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** by porting spike §Core (without beacons) and §Hero / §NavLabels (sizes, glow sprites, tether, behind-dimming, label clamp, portrait `heroFit = 0.42`).
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(flight): per-stop Core forms and orbiting hero navigation`

### Task 6: Click interactions

**Files:**
- Create: `src/flight/InspectSheet.tsx`, `src/flight/cursor.ts`, `src/flight/dock.ts`
- Modify: `Rig.tsx` (dock blend), panels (skill chips, used-in links, card dimming, role expand, Resume flash), `Debris.tsx` + `Hero3D.tsx` (burst on click)
- Test: `tests/unit/flight-inspect.test.tsx`, `tests/e2e/flight-interactions.spec.ts`

**Interfaces:**
- Produces: `openInspect(n: number)` (compute dock target from card/panel rects via `scales/fits` from PanelDriver, `lockScroll(true)`, remember focus), `closeInspect()`; `InspectSheet` (role="dialog", aria-modal, close button labelled "Close", Esc / backdrop close, focus to Close then back to the card, `data-lenis-prevent`, shows images when present); `initCursor(): () => void` (pointer: fine only).

- [ ] **Step 1: Failing tests** — unit: Esc closes, focus returns to opener, keys 1–4 ignored while open. e2e: at stop 2 clicking card 1 opens the dialog with its project name; wheel + key `3` while open leave hash `#projects` (Review Focus 3); Close restores scroll; clicking chip "React" lists matching projects and dims others; clicking a used-in link reaches stop 2 and opens that project; at stop 3 clicking a role expands its detail; Resume link keeps its real `href` and `download`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** by porting spike §openInspect/closeInspect, §Inspect, §Origin chips, §Experience roles, §Contact, Debris/belt `onClick` bursts, cursor ring + tilt block.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(flight): inspect dock, skill evidence, guild roles, bursts and cursor`

### Task 7: Hidden shards

**Files:**
- Create: `src/flight/scene/Relics.tsx`
- Modify: `FlightScene.tsx`, `Core.tsx` (gold satellites, gold shock, halo, whole state), `Hud.tsx`
- Test: `tests/unit/flight-relics.test.ts`, extend `flight-interactions.spec.ts`

**Interfaces:**
- Produces: `collectRelic(k: number, at: Vector3)` and `arriveRelic(k: number)` as plain functions (store + fx + toast) so they are unit-testable; Relics component only animates. Test hook: `window.__flightTest?.collect(k)` exists only when `import.meta.env.DEV`.

- [ ] **Step 1: Failing tests** — unit: collect sets `found[k]`, toasts "Shard of Grit found"; arrive toasts "The Core absorbs Grit · 1/4"; fourth arrival sets `whole` after 900 ms and toasts "All four shards found. The Core is whole."; collecting twice is a no-op. e2e: via the dev hook, HUD shows 4 filled diamonds and "The Core is whole".
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** by porting spike §Relics (spots, flight hop/spin/trail, arrival) and the satellite/halo parts of §Core.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(flight): hidden shard collectible`

### Task 8: Daylight world

**Files:**
- Modify: `palette.ts` (light values), every scene component that reads colours/blending, `flight.css` (light panel/HUD tokens), `Flight.tsx` (pass theme)
- Test: extend `tests/unit/flight-palette.test.ts`, `tests/e2e/flight-theme.spec.ts`, `tests/e2e/contrast.spec.ts`

**Interfaces:**
- Consumes: `useTheme()`; palette from Task 4.
- Produces: scene reads `palette(theme)` and lerps colours over 0.6 s on change (no remount, no camera change); light theme: fog/bg from daylight tokens, glass Core (`transmission ≈ 0.9`, `thickness`, low roughness), darker debris/wire/gates, stars hidden, glows/sparks/shocks/trails with `NormalBlending`, gold `#c98a1a`.

- [ ] **Step 1: Failing tests** — palette light: `additive === false`, gold `#c98a1a`, bg `#e9eff6`. e2e: toggling Daylight at stop 2 keeps hash and stop, canvas stays mounted (same element), `[data-flight-theme="light"]` set; axe + contrast checks pass on every panel and the HUD in both themes.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — PASS. Screenshot each stop in both themes for the review package.
- [ ] **Step 5: Commit** `feat(flight): daylight world`

### Task 9: Performance, accessibility pass, cleanup

**Files:**
- Modify: `scripts/lighthouse.mjs` budgets if needed, `tests/e2e/a11y.spec.ts` (run axe in flight mode at each stop), `README`/docs if they describe the old scroll
- Delete: `spike/`, `.playwright-mcp/`, flight-unused v1 code only if nothing in flat mode imports it (`useScrollT` stays if FlatPage uses it)

- [ ] **Step 1:** `npm run test:bundle` — entry chunk has no `WebGLRenderer`.
- [ ] **Step 2:** `npm run lighthouse` (mobile) — LCP < 2.5 s (LCP element = hero title), CLS < 0.1, accessibility ≥ 95. Record TBT honestly in the report; it will be higher than v1 because phones load the 3D right after first paint (spec §4).
- [ ] **Step 3:** `npx playwright test` (all projects) and `npx vitest run` — PASS.
- [ ] **Step 4:** Delete `spike/` and `.playwright-mcp/`; `npm run build:dev` succeeds.
- [ ] **Step 5: Commit** `chore(flight): perf/a11y pass and remove prototype`

---

**Out of this plan (unchanged from the old plan's Task 10, Roj's side):** real content and resume by ~Dec 8, Vercel import, absolute `og:image`, real-phone check. Cut order if time runs short (spec §8): Task 7 → comet in Task 6 → bursts in Task 6.
