# Guild Hall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the crystal-galaxy fly-through world with a warm low-poly guild-hall room that the scroll camera travels through, keeping the scroll driver, DOM panels, relic mechanic, a11y work and flat fallback.

**Architecture:** The scene layer (`src/flight/scene/`) is rewritten around one `Room` component (shell, hearth, station props, lights, embers) plus a hand-authored camera path in `route.ts`. Everything outside the scene (store, scroll driver, panels, rail, HUD, flat page) keeps its shape; the chapter set and content change first (Task 1) so every later task builds on the new ids. Old crystal code is deleted in the last task.

**Tech Stack:** React 19, @react-three/fiber 9, three 0.187, drei (already installed), Lenis, Vitest, Playwright. **No new dependencies.**

**Spec:** `docs/superpowers/specs/2026-12-04-guild-hall-design.md` (read it first; §4 depth/motion is a hard requirement). Earlier spec still holding: `docs/superpowers/specs/2026-11-28-flythrough-design.md`.

## Global Constraints

- Stops: 0 hero, 1 `quests`, 2 `roster`, 3 `armory`, 4 `offduty`, 5 `contact`. Keys `0`-`5`. `LAST = 5` in both `route.ts` and `scrollDriver.ts` (they mirror each other).
- Chapter ids are exactly `'quests' | 'roster' | 'armory' | 'offduty' | 'contact'`, numerals `I`-`V`, titles Quests, Roster, Armory, Off duty, Contact.
- **The camera and text never follow the cursor.** No pointer or device-tilt influence on the camera, ever. Only the lantern light and hover highlights read the pointer.
- Idle sway ≤ 0.06 world units, period ≈ 7 s, disabled under `prefers-reduced-motion: reduce` (which also means jump cuts between stops, no travel).
- Palette: charcoal / deep brown / stone grey / ember orange / parchment cream, ONE gold. No purple, neon or crystals. Two worlds: Hearth (night) and Dawn.
- No band, game or studio marks, no fan art, no audio, no new npm dependency, no blur/DoF pass.
- Resume link visible at every stop. The flat page carries all content and must work without WebGL.
- Lite tier (`QualityTier !== 'full'`): no shadow maps, 40 embers, DPR ≤ 1.5. Full tier: one shadow-casting hearth light, 1024 map, 100 embers.
- Content stays placeholder (`TBD …`); `build` stays gated on TBD (`build:dev` for previews). Dev server runs on port 3333.
- Commit after every task. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Variable project count: the quest board must render 1 to 8 cards without overlap or crash (and 0 → an empty-board line, not a blank panel).
- Empty or `TBD` off-duty lists and fewer than six skills: the armory shows empty slots, never `undefined`.
- Reduced motion: no travel, no sway, no ember motion; every stop still reachable by rail and keys 0-5.
- Old deep links (`/#origin`, `/#projects`) and bad hashes land on the hero, not a blank scene.
- WebGL context loss and the 8 s ready timeout still fall back to the flat page at the same chapter.
- Portrait phones (390×844, 360×640): every panel inside the viewport, text ≥ 13 px, targets ≥ 44 px (existing readability specs keep passing).

---

### Task 1: Chapter model, content and flat page

**Files:**
- Modify: `src/chapters.ts`, `src/content.ts`, `src/content.check.ts`, `src/FlatPage.tsx`, `src/components/Nav.tsx`, `src/hooks/useCurrentChapter.ts`, `src/scroll.ts`, `src/flight/scrollDriver.ts` (LAST, key regex), `src/flight/Rail.tsx`
- Create: `src/chapters/Quests.tsx`, `Roster.tsx`, `Armory.tsx`, `OffDuty.tsx` (flat-page sections replacing `Origin/Projects/Experience`; keep `Contact.tsx`, `Heading.tsx`); delete the three replaced files
- Test: `tests/unit/chapters.test.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Produces: `ChapterId` = the five ids in Global Constraints; `CHAPTERS` (5 entries, numerals I-V); `chapterForKey(e)` maps keys `1`-`5`; `chapterFromHash`. `Content.offDuty: { games: string[]; music: string[]; sideProjects: string[]; orgs: string[] }` (all placeholder `'TBD …'` one-item arrays). `Content.story` has 6 entries (stop 0-5, `{name, log}`), names: The Hearth, The Quest Board, The Roster, The Armory, The Off-duty Corner, The Party Slot; logs are short dry lines (first: "The board is clear. Pick a quest."). `Content.relics` unchanged.

- [ ] **Step 1: Write failing tests.** `chapters.test.ts`: `CHAPTERS.map(c=>c.id)` equals `['quests','roster','armory','offduty','contact']`; `chapterForKey({key:'5',...})` returns `'contact'`; `'6'` and `'0'` return `null`; `chapterFromHash('#armory')` is `'armory'`, `'#origin'` is `null`. `content.test.ts`: `content.story.length === 6`, `content.offDuty` has the four arrays, each non-empty.
- [ ] **Step 2: Run** `npx vitest run tests/unit/chapters.test.ts tests/unit/content.test.ts` → FAIL.
- [ ] **Step 3: Implement** the type, constants and content above. Flat page order: Quests, Roster, Armory, Off duty (About + How I build first, then the four lists), Contact; `Armory.tsx` lists skills by group. Update `content.check.ts` so it also scans `offDuty` for `TBD`.
- [ ] **Step 4: Run** `npx tsc --noEmit && npx vitest run` → fix every fallout (hash tests, nav tests). Expected: all pass.
- [ ] **Step 5: Commit** `feat: guild-hall chapter set (quests, roster, armory, off duty, contact) and content model`.

### Task 2: Panels for the new chapters

**Files:**
- Create: `src/flight/panels/QuestsPanel.tsx` (from `ProjectsPanel`), `RosterPanel.tsx` (from `ExperiencePanel`), `ArmoryPanel.tsx`, `OffDutyPanel.tsx`; delete `OriginPanel.tsx`, `ProjectsPanel.tsx`, `ExperiencePanel.tsx`
- Modify: `src/flight/Flight.tsx` (mount the five panels in chapter order), `src/flight/flight.css`
- Test: `tests/unit/flight-panels.test.tsx`

**Interfaces:**
- Consumes: `Panel({chapter, wide?, children})` (chapter index 0-4 now); `content`, `projectsUsing(skill, projects)`, `openInspect(n)` from `dock.ts`, `goToStop(k)`.
- Produces: the `skill` chip/"used in" behaviour moves into `ArmoryPanel` unchanged (chips set `skill`, "used in" buttons call `showProject` → `goToStop(1)` then `openInspect`).

- [ ] **Step 1: Failing tests** in `flight-panels.test.tsx`: renders five `<section>` panels with ids `quests roster armory offduty contact`; `ArmoryPanel` shows exactly 6 slot buttons even when only 2 skills exist (4 are `aria-disabled` empty slots); `QuestsPanel` with 0 projects shows the line "The board is clear."; with 8 projects shows 8 cards; `OffDutyPanel` renders the `about` text first and a heading per non-empty list.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Quests cards keep the existing compact-row portrait CSS (`.cards`, `.card`, 44 px targets). Armory: first six skills become `.slot` buttons (same `aria-pressed` chip logic), the remainder a `<details>` "Pack (n)". Off duty: character sheet (`about`, `howIBuild` in a `<details>`), then lists. Reuse existing `.rv` reveal classes.
- [ ] **Step 4: Run** `npx vitest run tests/unit/flight-panels.test.tsx` → PASS.
- [ ] **Step 5: Commit** `feat(flight): panels for quests, roster, armory, off duty, contact`.

### Task 3: Room layout data and the camera path

**Files:**
- Create: `src/flight/scene/hall/layout.ts`
- Modify: `src/flight/route.ts` (full rewrite, same exports), `src/flight/scene/Rig.tsx`
- Test: `tests/unit/flight-route.test.ts` (rewrite), `tests/unit/flight-layout.test.ts`

**Interfaces:**
- Produces in `layout.ts` (units: floor 16×16, walls 8 high, hearth on the back wall `z = -8`, quest board left wall `x = -8`, armory + shelf right wall `x = 8`, roster table front-left, poster front-right): `export const ROOM = { w: 16, d: 16, h: 8 }`; `export type Station = { id: 'hearth'|ChapterId; at: Vector3 /* camera */; look: Vector3 /* target */; panel: [number, number] /* offset from the look point, world units */ }`; `export const STATIONS: Station[]` (6 entries, index = stop); `export const PROPS` (positions of hearth, board, armory, shelf, table, poster, lantern, window).
- Produces in `route.ts`, same names as today: `STOPS` (now `{at, look, panel}`), `LAST` (5), `CAM_GAP`, `pathAt(c: number, pos: Vector3, fwd: Vector3): void` (c in [-1, LAST]; `[-1,0]` is a short push-in from the doorway; `fwd` = normalised `(look(c) − pos)` with look interpolated between stops, giving look-ahead), `targetC(p)`, `stopForProgress(p)`, `panelSpot(chapter, portrait)`, `right`, `frameUp`, `local`, `heroFit`. Remove `coreSpot`.

- [ ] **Step 1: Failing tests.** `flight-layout.test.ts`: for each stop `i`, the angle between `(look−at)` and the direction from `at` to the station's prop is < 12°; every `at` is inside the room (`|x| < 8`, `|z| < 8`, `0.5 < y < 7`); no two consecutive stops are closer than 2 units. `flight-route.test.ts`: `pathAt(i)` equals `STOPS[i].at` for integer `i`; the path is continuous (max step between `c` samples at 0.01 < 0.6 units); **parallax**: with a 55° `PerspectiveCamera` placed by `pathAt(2.5)`, the screen-space shift of a point 3 units ahead vs a point 12 units ahead, when `c` moves from 2.5 to 2.6, has ratio ≥ 1.5.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `layout.ts` with hand-authored numbers satisfying the tests (hero: centre doorway, camera low and wide on the hearth; each later stop frames its prop with the panel offset to one side). Implement `pathAt` as a centripetal `CatmullRomCurve3` through the `at` points (built once) with `look` blended by the same parameter. In `Rig.tsx`: keep damping, `shared.c`, `shared.hero` (now 1 at the hero stop), docking behaviour and FOV from speed; add idle sway: `pos.y += 0.05*sin(t*0.9)`, `pos.x += 0.04*sin(t*0.7+1)` when not reduced-motion (read `matchMedia` once). Rig must not import or read any pointer state.
- [ ] **Step 4: Run** `npx vitest run tests/unit/flight-route.test.ts tests/unit/flight-layout.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(flight): hall layout and a camera path with look-ahead and idle sway`.

### Task 4: Room shell, hearth and lighting (replaces the world)

**Files:**
- Create: `src/flight/scene/hall/Room.tsx` (walls, floor, ceiling void, window frame), `Hearth.tsx` (stone arch, fire, flicker light, mantel), `Embers.tsx`, `src/flight/scene/hover.ts` (move `hover` out of `Debris.tsx`)
- Modify: `src/flight/scene/FlightScene.tsx` (mount `Room`, drop `World/Debris/Core/Hero3D/HeroShards/Relics`), `src/flight/palette.ts` (new `HallPalette`), `tests/unit/flight-palette.test.ts`
- Test: `tests/unit/flight-palette.test.ts`, `tests/unit/flight-hearth.test.ts`

**Interfaces:**
- Produces: `type HallPalette` (`bg, fog, wall, floor, wood, stone, ember, flame, gold, parchment, window, ambient, hearthIntensity, panelText, additive`), `palette(theme: Theme): HallPalette`, `mixPalette(a, b, t)`; `export const flicker = (t: number, seed?: number): number` in `Hearth.tsx` (smooth noise in `[0.85, 1.15]`, never strobing); `Hearth({ pal, tier })`; `Embers({ pal, count })`; `hover` from `hover.ts` (same cursor-pointer handlers as before).
- Consumes: `corePos` is gone; `relicFx.corePos` (Task 7) will point at the hearth.

- [ ] **Step 1: Failing tests.** Palette: both themes define every key; `palette('dark').gold !== palette('dark').ember`; `mixPalette(a,b,0)` equals `a`. `flicker`: 2000 samples over 10 s stay within `[0.85, 1.15]` and the per-frame (1/60 s) change never exceeds 0.04 (no strobing).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Room is one `<group>` of flat-shaded `meshStandardMaterial` boxes (back wall, left wall, floor with plank lines via a few thin dark boxes, a dark void plane beyond). Hearth: block stone arch from boxes, flame = 3 flat cones with emissive, one `pointLight` at the firebox (intensity × `flicker`) casting shadows on `tier==='full'` only (`shadow-mapSize` 1024). `Embers`: one `Points` buffer, positions advanced per frame, `count` from tier; no per-frame allocation. `FlightScene` keeps `useFadedPalette`/`Themed` structure, retyped to `HallPalette`, fog density tuned so the back wall reads dimmer than the table.
- [ ] **Step 4: Run** `npx tsc --noEmit && npx vitest run tests/unit/flight-palette.test.ts tests/unit/flight-hearth.test.ts` → PASS. Then `npm run dev` (port 3333), open `/?mode=flight`, confirm the hearth lights an empty room and the camera glides when scrolling.
- [ ] **Step 5: Commit** `feat(flight): hall shell, hearth fire and ember lighting`.

### Task 5: Station props

**Files:**
- Create: `src/flight/scene/hall/QuestBoard.tsx`, `Armory.tsx` (rack + shelf + record), `RosterTable.tsx`, `PartySign.tsx`, `Dressing.tsx` (lantern, stool, candle, basket)
- Modify: `src/flight/scene/hall/Room.tsx` (mount them at `PROPS` positions)
- Test: `tests/unit/flight-props.test.ts`

**Interfaces:**
- Produces: `cardSlots(n: number, cols?: number): { x: number; y: number }[]` (pure; lays `n` parchment cards in a grid within the board's 5.6 × 3.6 area, shrinking card size as `n` grows, no overlap) exported from `QuestBoard.tsx`; each prop component takes `{ pal: HallPalette; tier: QualityTier }`; `QuestBoard` reads `content.projects.length`.
- Props are click targets: each uses `hover` and `onClick={() => goToStop(k)}` with its stop number.

- [ ] **Step 1: Failing test** for `cardSlots`: for `n` in 0..8 returns `n` slots; no two card rectangles overlap; all lie inside the 5.6 × 3.6 board; `cardSlots(0)` is `[]`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the props from simple boxes/cylinders (flat shading, matching the reference image): gold-framed board with parchment cards (a gold wax disc on shipped projects, where "shipped" = has `links.demo` or `links.repo`); armory rack with six square slots, each holding a tiny distinct primitive; shelf with 5 book spines, a record, and the **hidden gold trinket spot reserved** (Task 7); roster table with 3 pinned cards and a candle (small flickering light-less emissive); "PARTY SLOT OPEN" sign is an `Html`-free textured plane drawn from a `CanvasTexture` (text is decorative; the real link lives in the Contact panel).
- [ ] **Step 4: Run** `npx vitest run tests/unit/flight-props.test.ts` → PASS; visual check at each stop via the dev server.
- [ ] **Step 5: Commit** `feat(flight): quest board, armory, roster table, party sign and dressing`.

### Task 6: Lantern cursor, hover highlights and depth layering

**Files:**
- Create: `src/flight/scene/hall/Lantern.tsx`
- Modify: `src/flight/cursor.ts` (lantern look: warm dot + ring, same hover/press classes), `src/flight/flight.css` (`.cursor-*` colours), `src/flight/scene/hall/Room.tsx` (pointer plumbing)
- Test: `tests/unit/flight-lantern.test.ts`

**Interfaces:**
- Produces: `lanternTarget(point: Vector3, normal: Vector3, out: Vector3): Vector3` (pure: `point + normal·0.9`); `Lantern({ pal, tier })` renders one warm `pointLight` (distance 7, intensity 14) damped toward the last pointer hit on the room group (`onPointerMove` from R3F; no hit → fades out over 0.6 s); an `onPointerOver` highlight sets a gold emissive on the hovered prop (shared helper `useHighlight()` in `hover.ts`).
- Consumes: R3F pointer events only. **Must not touch the camera.**

- [ ] **Step 1: Failing test:** `lanternTarget` offsets along the normal by 0.9; given `normal = (0,0,0)` it returns `point` unchanged (no NaN).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; touch devices (`pointer: coarse`) skip the follow light; `useHighlight` is a no-op under reduced motion only for the *transition* (the highlight itself stays).
- [ ] **Step 4: Run** `npx vitest run tests/unit/flight-lantern.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(flight): lantern cursor light and hover highlights`.

### Task 7: Trinkets (relics) and the hearth flare

**Files:**
- Create: `src/flight/scene/hall/Trinkets.tsx`
- Modify: `src/flight/relics.ts` (`arriveRelic`/whole behaviour), `src/flight/store.ts` (no shape change; reuse `found`, `whole`, `fx.gold`), `src/flight/scene/hall/Hearth.tsx` (read `fx.gold`, `getUI().whole`)
- Test: `tests/unit/flight-relics.test.ts`

**Interfaces:**
- Produces: `TRINKET_SPOTS: [Vector3, Vector3, Vector3, Vector3]` in `layout.ts` (one in each of: shelf, under the roster table, on the mantel, behind the board), `Trinkets({ pal })`. `relicFx.corePos()` now returns the hearth position; toasts read "Trinket of {name} found" and, after the fourth, "All four trinkets found. The hearth blazes."
- Collecting sets `found[k]`; the trinket flies to the hearth (same 0.85 s ease and `arriveRelic(k)`); each arrival adds `fx.gold = 1` (hearth intensity ×1.4 decaying), and `whole` holds a gold-tinted blaze for 6 s then settles to a permanent warmer baseline.
- Keep the DEV-only `window.__flightTest.collect(k)` hook used by e2e.

- [ ] **Step 1: Update failing tests** in `flight-relics.test.ts` to the new toast strings and assert `relicFx.corePos()` equals `PROPS.hearth`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** (reuse the trail/arc code from the old `Relics.tsx` before it is deleted in Task 10 — copy, then adapt positions to `TRINKET_SPOTS`).
- [ ] **Step 4: Run** `npx vitest run tests/unit/flight-relics.test.ts tests/unit/flight-store.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(flight): hidden trinkets that flare the hearth`.

### Task 8: Hero, HUD copy and nav markers

**Files:**
- Modify: `src/flight/HeroCopy.tsx`, `src/flight/heroText.ts`, `src/flight/NavLabels.tsx`, `src/flight/Hud.tsx`, `src/flight/Rail.tsx`, `src/flight/flight.css`
- Test: `tests/unit/flight-hero.test.tsx`

**Interfaces:**
- Produces: `HERO_TEXT` = `{ kicker: 'The hall is lit', title: content.name, sub: 'Main programmer · Lead · Ships', hint: 'Scroll to enter · keys 0–5 jump' }`; `NavLabels` now renders five small station markers (buttons, ≥ 44×44 hit area, `tabIndex 0`, label text = chapter title) anchored to the prop screen positions at the hero, hidden when `shared.hero < 0.3`; Rail has five dots; Hud shows the log line from `content.story[stop].log` and the trinket count.
- The behind-object dimming from the old crystal labels is removed (markers are always full-contrast, AA).

- [ ] **Step 1: Failing test:** hero renders name, sub line and hint; five markers each named by chapter title; pressing Enter on the "Armory" marker calls `goToStop(3)` (mock `scrollDriver`).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Marker projection reuses the per-frame projector pattern in `Hero3D.tsx` (read it before it is deleted); keep the skip link and the pre-ready silhouette (swap its crystal for a simple hearth shape in `src/core/Silhouette.tsx` if that file is used by the flight loading state).
- [ ] **Step 4: Run** `npx vitest run` → PASS; check the hero in the browser at 1440×900 and 390×844.
- [ ] **Step 5: Commit** `feat(flight): hearth hero, station markers and rail for five chapters`.

### Task 9: Dawn world and the theme toggle

**Files:**
- Modify: `src/flight/palette.ts` (Dawn values), `src/flight/scene/hall/Room.tsx` (window pane + light shaft), `src/components/ThemeToggle.tsx` (labels), `tests/e2e/flight-theme.spec.ts`
- Test: `tests/unit/flight-palette.test.ts`, `tests/e2e/contrast.spec.ts`

**Interfaces:**
- Consumes: `palette('light')`, `mixPalette`. Dawn: cool pale window light through the back-wall window (a `spotLight`, soft), hearth intensity × 0.25 with embers still, walls lifted to warm grey. Toggle `aria-label`s: "Switch to dawn" / "Switch to hearth".

- [ ] **Step 1: Failing tests:** Dawn `ambient` > Hearth `ambient`; Dawn `hearthIntensity` < Hearth's; the toggle label flips; **panel text and plates meet 4.5:1 in both worlds at every stop** (extend `contrast.spec.ts`, it already measures hero title and panels).
- [ ] **Step 2: Run** `npx playwright test contrast flight-theme --workers=1` → FAIL.
- [ ] **Step 3: Implement**; keep the 0.6 s palette crossfade (`useFadedPalette`).
- [ ] **Step 4: Run** the same command → PASS.
- [ ] **Step 5: Commit** `feat(flight): dawn world and hearth/dawn toggle`.

### Task 10: Delete the crystal world; fix tests and e2e

**Files:**
- Delete: `src/flight/scene/Core.tsx`, `Debris.tsx`, `Effects.tsx` (move `Sparks`/`spawnSparks` and `glowTexture`, `blendOf` into `src/flight/scene/hall/sparks.ts` first if still used), `Hero3D.tsx`, `HeroShards.tsx`, `gamepad.ts`, `Relics.tsx`, `World.tsx`, `forms.ts`, `src/core/*` (v1 flat-page 3D: delete only if nothing imports it; else leave), `tests/unit/flight-forms.test.ts`, `tests/unit/flight-gamepad.test.ts`
- Modify: every test and e2e that references `Core`, crystals, `Touch the Core`, `#origin`, `#projects` (`tests/e2e/flight.spec.ts`, `flight-interactions.spec.ts`, `inspect.spec.ts`, `nav.spec.ts`, `smoke.spec.ts`, `fallback.spec.ts`)
- Test: whole suite

- [ ] **Step 1: Delete** the files above; run `npx tsc --noEmit` and fix every import.
- [ ] **Step 2: Update e2e** to the new copy and ids: hero text, keys 0-5, deep link `/#armory` starts at stop 3, old `/#origin` lands on the hero, clicking the hearth/markers flies to stop 1, the WebGL-loss and ready-timeout fallbacks keep the chapter.
- [ ] **Step 3: Add the depth e2e** `tests/e2e/flight-depth.spec.ts`: at stop 2, record the screen x of two DEV-exposed probe points (`window.__flightTest.probe('near'|'far')` projected by the live camera), scroll 60 px, and assert the near point moved ≥ 1.5× the far point; and assert `matchMedia reduce` emulation yields no sway (camera position identical across two frames 500 ms apart at a stop). Expose `probe` in the same DEV-only hook.
- [ ] **Step 4: Run** `npx vitest run && npx playwright test --workers=2` → all pass (the readability specs at 390×844, 360×640 and 1366×768 stay green; if a panel overflows, fix the panel CSS, not the thresholds).
- [ ] **Step 5: Commit** `chore(flight): remove the crystal world; tests and e2e for the hall`.

### Task 11: Performance, accessibility and polish pass

**Files:**
- Modify: whatever the measurements point to (`Embers.tsx` counts, `Hearth.tsx` shadows, `FlightScene.tsx` DPR)
- Test: `tests/e2e/a11y.spec.ts`

- [ ] **Step 1: Measure** Lighthouse (desktop, default and `?mode=flight`) and a 6× CPU-throttled run: targets LCP < 2.5 s, CLS < 0.05, a11y 100, camera frame time under 16.7 ms median on the dev machine.
- [ ] **Step 2: Fix** what misses (lower ember count, drop shadows to hearth-only, merge static room boxes into one geometry).
- [ ] **Step 3: Verify** the flat fallback matches content (open `/?mode=flat`, every chapter and the Resume link present), keyboard path (Tab reaches skip link, five markers, rail, panels; focus lands in the arrived panel), and reduced motion (jump cuts).
- [ ] **Step 4: Run** `npx playwright test a11y contrast --workers=1` → PASS.
- [ ] **Step 5: Commit** `perf(flight): hall budget and accessibility pass`.
