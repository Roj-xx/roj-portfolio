# Full-page sections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the five small world-space panels with full-page sections. The flight pauses at each stop while scrolling steps through the section's content (carousel, year scroll, flip cards), then flies on.

**Architecture:**
- A pure scroll map (`src/flight/scrollMap.ts`, no three.js) cuts the page into fly and hold segments.
- The scroll driver writes the mapped state (`c`, `stop`, `h`, `step`, section visibility) to a shared object on every scroll event.
- The camera (`Rig`) reads `c` from it.
- Sections are fixed full-viewport DOM layers that read `step` from the React store and `h` from a CSS variable.
- `PanelDriver`, the inspect camera dock, the skill filter and the Experience Core split are deleted.

**Tech Stack:** React 19, TypeScript, Vite 8, three.js with @react-three/fiber, Lenis, Tailwind 4 and plain CSS in `src/flight/flight.css`, vitest with jsdom, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-full-page-sections-design.md`. Read it before any task. The visual reference is in the gitignored mockups `.superpowers/brainstorm/426-1796634612/content/contact-v4.html` and `beyond-v1.html`, which are on disk in this checkout. Reuse their CSS and SVG icons, mapped to the theme variables.

## Global Constraints

- No new dependencies. three.js stays out of the entry chunk, so `scrollMap.ts`, `scrollDriver.ts`, `store.ts` and everything under `src/flight/sections/` must not import `three` or anything under `src/flight/scene/`. The bundle test (`tests/bundle/bundle.test.ts`) enforces this.
- Colours come only from the theme variables `--bg`, `--fg`, `--muted`, `--accent` and `--line` (`src/index.css`), plus `--gold` in flight.css. Derive a card colour with `color-mix(in srgb, var(--fg) 4%, var(--bg))`. AA contrast in both themes, `data-theme="light"` included.
- Copy is plain and comes from `src/content.ts`. Text containing `TBD` fails `npm run build`.
- Reduced motion (`reducedMotion()` from `src/flight/reveal.ts`, or the CSS `@media (prefers-reduced-motion: reduce)`):
  - holds and steps still work
  - slides, the year roll, the text rise and the count-up switch instantly
  - the rotating word stays "web apps."
  - flip cards show the back text under the front instead of rotating
- A section that is not the current stop's is `inert` and `aria-hidden`, as `Panel.tsx` does today. `panelEls[chapter]` stays the section element, so focus on arrival keeps working.
- Every control is a real `<button>` or `<a>` with an accessible name. Hit targets are at least 44×44 px.
- Portrait means `innerWidth / innerHeight < 0.8`, or the CSS `(max-aspect-ratio: 4/5)`, matching the existing code.
- Line endings: files are CRLF in the working tree. Edit tools handle this; don't run sed on whole files.
- Commit after each task. End every message with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Never push.
- Fast checks per task: `npx vitest run <files>` and `npx tsc -b`. The full gate is `npm run build`, and e2e is `npx playwright test`.

## Review Focus

1. **A fast fling or trackpad momentum across a hold must not skip the first step.** The SETTLE part of the hold covers this. Test: in Task 1, `mapScroll` at the hold start plus SETTLE×0.99 has `step 0` and `h 0`.
2. **Deep link or reload at `/#projects` must land at the start of the Projects hold, showing slide 1**, not mid-fly. Test: in Task 2, `initFlightScroll` with hash `#projects` scrolls to `holdStart(segs, 2) * maxScroll`.
3. **Resizing or rotating mid-hold keeps the same step.** Progress is preserved, and every segment scales with the viewport, so this holds by construction. Test: in Task 2, resize while at Projects step 3 and expect the step to still be 3.
4. **Tab into an element on a later step** (a slide 4 button, or a role card further down) must scroll the page to that step, so the focused thing is visible. Test: in Task 5 (Projects), focusing slide 4's button calls `scrollTo` with the y of step 3.
5. **The Copy buttons need a clipboard fallback.** If the clipboard is missing or rejects (an insecure context, or a denied permission), the user still gets a way to copy. Test: in Task 8, with `navigator.clipboard` undefined, clicking Copy selects the email text and shows "Press Ctrl+C to copy".

---

### Task 1: Scroll map

**Files:**
- Create: `src/flight/scrollMap.ts`
- Test: `tests/unit/scroll-map.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const FLY = 1.6, STEP = 0.9, SETTLE = 0.5 // screens
  export type Seg = { kind: 'fly' | 'hold'; stop: number; from: number; len: number; steps: number } // fly: stop = destination; from/len in screens
  export type Mapped = { c: number; stop: number; h: number; step: number; seg: Seg; u: number } // u = 0..1 within seg
  export function buildSegments(steps: number[]): Seg[] // steps[i] = step count of stop i+1; order: fly→1, hold 1, fly→2, hold 2, …
  export const totalScreens: (segs: Seg[]) => number
  export function mapScroll(segs: Seg[], y01: number): Mapped // y01 = scrollY / maxScroll, clamped
  export function holdStart(segs: Seg[], stop: number): number // y01; stop 0 → 0
  export function stepY(segs: Seg[], stop: number, step: number): number // y01 where that step begins (inside its hold)
  export function sectionVis(m: Mapped, chapter: number): number // 0..1 for section chapter (0-based = stop chapter+1)
  ```
- Rules:
  - A hold's length is `SETTLE + steps * STEP`.
  - Fly from stop i to i+1: `c = i + smoother(u)`, using the same quintic `smoother` as `route.ts`, written locally. `stop = u < 0.5 ? i : i+1`.
  - Hold: `c = stop`. `h = clamp((s - SETTLE) / (steps * STEP), 0, 1)`, where `s` is screens into the hold. `step = min(steps - 1, floor(h * steps))`.
  - `sectionVis`:
    - 1 in its hold
    - ramps 0→1 over the last 25% (`u` 0.75→1) of the fly into it
    - ramps 1→0 over the first 25% of the fly out of it
    - 0 elsewhere

- [ ] **Step 1: Write the failing tests** in `tests/unit/scroll-map.test.ts`, using `const segs = buildSegments([1, 5, 6, 2, 1])`:
  - `it('orders fly and hold segments and sums their lengths')`:
    - `segs.map(s => s.kind + s.stop)` equals `['fly1','hold1','fly2','hold2','fly3','hold3','fly4','hold4','fly5','hold5']`
    - `totalScreens(segs)` is close to `5*1.6 + 5*0.5 + (1+5+6+2+1)*0.9`
  - `it('c is exactly the stop throughout a hold')`: for y01 sampled across `[holdStart(segs,2), holdStart(segs,2)+len]`, `mapScroll(...).c === 2`.
  - `it('c is continuous and never decreases')`: 2000 samples of y01 in 0..1; consecutive `c` differ by at most 0.05 and are never smaller.
  - `it('the settle keeps step 0 and h 0')`: at `holdStart(segs,2) + (SETTLE*0.99)/totalScreens(segs)`, `step` is 0 and `h` is 0.
  - `it('steps advance one per STEP screens and clamp at the last')`:
    - `mapScroll(segs, stepY(segs,2,3)+1e-6).step === 3`
    - at the end of hold 2, step is 4
  - `it('holdStart round-trips')`: for k in 1..5, `mapScroll(segs, holdStart(segs,k)+1e-6)` gives `stop k`, kind `'hold'`, `h 0`. `holdStart(segs,0) === 0`.
  - `it('section visibility fades at the ends of the flights')`:
    - chapter 1 is 1 inside hold 2
    - 0 at the middle of fly 2
    - between 0 and 1 at `u = 0.9` of fly 2
    - 0 inside hold 1
- [ ] **Step 2:** Run `npx vitest run tests/unit/scroll-map.test.ts`. Expected: FAIL, because the module is missing.
- [ ] **Step 3:** Implement `src/flight/scrollMap.ts` to the interface above. Pure, with no imports from three or the scene.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit `feat: scroll map with fly and hold segments`.

### Task 2: Drive scroll, store and camera from the map

**Files:**
- Modify: `src/flight/scrollDriver.ts`, `src/flight/store.ts`, `src/flight/Flight.tsx:111`, `src/flight/scene/Rig.tsx`, `src/flight/route.ts:46-47`, `src/flight/formMorph.ts:6-11`, `src/flight/scene/Core.tsx:119`
- Test: `tests/unit/flight-scroll.test.ts`, `tests/unit/flight-route.test.ts`, `tests/unit/flight-forms.test.ts` (update)

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - In `store.ts`:
    - `FlightUI` gains `step: number` (initial 0). `resetFlightUI` resets it.
    - `export const scroll: { m: Mapped; vis: number[] }`, written by the scroll driver on every scroll and resize. `vis[ch] = sectionVis(m, ch)`.
  - In `scrollDriver.ts`:
    - `export const STEPS: number[] = [1, content.projects.length, max(work, lead roles), 2, 1]`. Work and lead counts come from the new `kind` field in Task 4. Until then, use 6.
    - `export const SEGS = buildSegments(STEPS)`
    - `export function goToStep(stop: number, step: number)` scrolls to `stepY` (Lenis duration 0.6, or plain `scrollTo` when Lenis is absent).
  - `formMorph.ts`: `xpFill(m: Mapped): number` returns:
    - 0 before the Experience stop (`m.c < 3`)
    - 1 after it (`m.c > 3`)
    - `m.h` in hold 3
    - 0 in fly 3
    - `XP_SCROLL` and the cube-root logic are removed.
- Behaviour:
  - The spacer height is `(totalScreens(SEGS) + 1) * 100vh`, so the max scroll equals `totalScreens` screens.
  - `syncStop` takes the mapped stop.
  - `goToStop(k)` targets `holdStart(SEGS, k)`.
  - `setUI({ step })` runs only when the step changes.
  - Each section element gets `--h` set to the hold's `h` when it is the current stop, and `--v` set to `vis[ch]`.
  - `Rig` uses `scroll.m.c` in place of `targetC(scrollProgress())`, both for the deep-link warp and the damped target. The `dock` branch stays until Task 3.
  - `Core` reads `xpFill(scroll.m)`.
  - Delete `targetC` and `stopForProgress` and their tests.

- [ ] **Step 1: Update the tests.**
  - `flight-scroll.test.ts`:
    - `goToStop(2)` calls `scrollTo` with `holdStart(SEGS,2) * maxScroll`.
    - With hash `#projects`, `initFlightScroll` scrolls to the same y. This is Review Focus 2.
    - `syncStop`-driven `step` updates once per change.
    - Simulated resize at step 3 keeps `getUI().step === 3`. This is Review Focus 3. Mock `scrollHeight`/`innerHeight` as the existing tests do.
  - `flight-forms.test.ts`: `xpFill` cases are 0 at c<3, h in hold 3, 1 past 3.
  - Remove the `targetC`/`stopForProgress` cases from `flight-route.test.ts`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/flight-scroll.test.ts tests/unit/flight-forms.test.ts tests/unit/flight-route.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement as described.
- [ ] **Step 4:** Run the same tests plus `npx tsc -b`. Expected: PASS.
- [ ] **Step 5:** Run `npm run dev`. With key 2, the camera parks at Projects, and scrolling about 4 screens keeps it parked before it flies to Experience. Check in the browser pane.
- [ ] **Step 6:** Commit `feat: scroll holds at each stop`.

### Task 3: Full-page section layer; remove the projected panels

**Files:**
- Modify: `src/flight/panels/Panel.tsx`, `src/flight/flight.css` (`.panel` rules at lines 13–34, 168–170, 193, 215–216), `src/flight/scene/FlightScene.tsx` (drop `<PanelDriver/>`), `src/flight/dock.ts`, `src/flight/scene/Rig.tsx`, `src/flight/store.ts`, `src/flight/scene/Core.tsx` (split/shard code lines ~128–227), `src/flight/scene/Effects.tsx` (Comet), `src/flight/palette.ts` (`comet`), `src/flight/route.ts` (`STOPS[*].core` values, `panelSpot`)
- Delete: `src/flight/scene/PanelDriver.tsx`, `src/flight/skills.ts`, `tests/unit/flight-skills.test.ts`
- Test: `tests/unit/flight-panels.test.tsx`, `tests/unit/flight-inspect.test.tsx`, `tests/unit/flight-store.test.ts` (update)

**Interfaces:**
- Consumes: `scroll.vis` and `--h`/`--v` from Task 2.
- Produces:
  - `Panel` keeps its props `{ chapter; wide?; children }` and still renders `<section class="panel">` with id, kicker, inert and aria-hidden.
  - It is now `position: fixed; inset: 0`, full viewport, and gets `opacity: var(--v)`.
  - `visibility: hidden` when `--v` is 0. The driver sets `style.visibility`.
  - `pointer-events` is on only when `--v` ≥ 0.5.
  - `--rv` is set equal to `--v`, so the existing `.rv` stagger still runs.
  - The inner wrapper `.sec` has max-width 1240 px, padding `0 7%`, and is height 100%.
  - Portrait sections start below `PORTRAIT_BAND_TOP * 100vh` and end above the 120 px bottom rail.
- Removals, each with its tests:
  - `PanelDriver`, `scales`, `fits` and `dock` (`openInspect` just locks scroll and sets `inspect`; `closeInspect` refocuses the opener button through `[data-card="n"]`)
  - Rig's dock lerp, `skill`, `split` and `role` in `FlightUI`
  - Core's split damp, shards and the stop-3 click toggle (the Core click at stop 3 now does nothing)
  - `fx.comet` and the Comet effect, palette `comet`
  - `projectsUsing` and `skills.ts`
- Core spots: set new `STOPS[i].core` values for stops 1–5 so the Core sits in each layout's empty area (spec 5.2 table), by eye at 1440×900 and 1280×800. `STOPS[i].panel` is no longer read for DOM. Delete `panelSpot` if nothing else uses it.

- [ ] **Step 1: Update the tests.**
  - `flight-panels.test.tsx` keeps the inert/aria tests. Add `it('a section is shown with the scroll driver visibility')`: set `scroll.vis[1] = 1`, call the driver's apply function (export it as `applySections()` from `scrollDriver.ts`), and expect `panelEls[1].style.visibility` to be `'visible'` and `--v` to be `'1'`.
  - `flight-inspect.test.tsx`: `openInspect(n)` at stop 2 sets `inspect`, and `closeInspect` focuses `[data-card="n"]`. No dock assertions.
  - `flight-store.test.ts`: drop `skill`/`split`/`role`.
- [ ] **Step 2:** Run `npx vitest run tests/unit`. Expected: FAIL in the updated files.
- [ ] **Step 3:** Implement. Existing panel contents stay as they are for now. They render inside the full-page layer until Tasks 5–9 replace them.
- [ ] **Step 4:** Run `npx vitest run tests/unit && npx tsc -b && npx oxlint`. Expected: PASS, with no unused exports flagged.
- [ ] **Step 5:** Commit `refactor: sections are full-page layers; drop panel projection, dock, skill filter and role shards`.

### Task 4: Content fields

**Files:**
- Modify: `src/content.ts`, `scripts/check-content.ts` (or `src/content.check.ts`, whichever holds the checks)
- Test: `tests/unit/content.test.ts`

**Interfaces:**
- Produces, with types added to `Content`:
  - `origin: { words: string[]; line: string; tech: string[] }` set to:
    - words: `['web apps.', 'games.', 'tools.', 'backends.']`
    - line: `'Lead programmer. I get projects shipped.'`
    - tech: `['React', 'TypeScript', 'Node.js', 'Flutter', 'Firebase Firestore', 'Unity']`. Shown as "Firebase" via `label = name.replace(' Firestore', '')`.
  - `Project.status: string` and `Project.short: string`, with the exact values in spec 5.4.
  - `ExperienceItem.kind: 'work' | 'lead'`. The first 4 entries are `'work'` and the next 6 are `'lead'`.
  - `Honour.card?: 'big' | 'small'` and `Honour.label?: string`:
    - big: HANDA (`'Champion · 2026'`), Marinduque Innovation Fest Hackathon (`'Champion · 2026'`), Level Up 3.0 (`'Champion'`), DOST Provincial Pitching (`'Champion'`)
    - small: Top 12 PH Startup Week (`'Finalist'`), Base Hackathon (`'2nd Runner-up'`), Startup Exhibitor (`'Exhibitor · 2026'`), Dean's Lister (`'Academic'`)
  - `contact.phone: '+639955436453'`, `contact.facebook: 'https://www.facebook.com/roojjj.xx'`, `contact.discord: 'https://discord.com/users/889526388477005924'`.
  - `export function honourStats(h: Honour[]): { champs: number; awards: number; certs: number }`:
    - champs = titles starting with `'Champion'`
    - awards = entries excluding the one titled `'Trainings & certifications'`
    - certs = that entry's `note.split('; ').length`
- Check script: every `origin.tech` name must be in the Tech skills group.

- [ ] **Step 1: Write the failing tests** in `content.test.ts`:
  - `honourStats(content.honours)` equals `{ champs: 4, awards: 11, certs: 14 }`
  - experience kinds count 4 work and 6 lead
  - every project has a non-empty `status` and `short`
  - exactly 4 big and 4 small cards
- [ ] **Step 2:** Run `npx vitest run tests/unit/content.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Add the fields and values.
- [ ] **Step 4:** Run `npx vitest run tests/unit/content.test.ts && npx tsx scripts/check-content.ts`. Expected: PASS.
- [ ] **Step 5:** Update `STEPS[2]` in `scrollDriver.ts` to the max of the two kind counts. Commit `feat: content for the full-page sections`.

### Task 5: Origin and Projects sections

**Files:**
- Create: `src/flight/sections/icons.tsx` (tech, contact, Beyond and arrow icons as small components taken from the mockup SVGs)
- Modify: `src/flight/panels/OriginPanel.tsx`, `src/flight/panels/ProjectsPanel.tsx`, `src/flight/flight.css`
- Test: `tests/unit/flight-sections.test.tsx` (new)

**Interfaces:**
- Consumes: `content.origin`, `Project.status/short`, `getUI().step`, `goToStep` (Task 2), `openInspect` (Task 3).
- Produces: `export function TechIcon({ name }: { name: string })`, `export function SocialIcon({ id }: { id: 'phone' | 'linkedin' | 'facebook' | 'github' | 'discord' | 'copy' | 'check' })`, `export function BeyondIcon({ id }: { id: keyof Content['beyond'] })`.
- Origin, as in the mockup:
  - kicker
  - `<h2>I build <span class="swap">{word}</span></h2>`. The word rotates every 2000 ms only while `stop === 1` and not reduced motion. `aria-live` is off, with the full list in a visually-hidden span.
  - `content.origin.line`
  - a row of 6 tiles (icon plus label) that lift on hover. Tiles are not buttons.
- Projects:
  - One `.slide` per project, translated by `step`.
  - Kicker `0{n+1} / 0{len} · {status}`, then `<h3>` name, `short`, the meta line `{role} · team of {teamSize} · {timeline}` (with "solo" when teamSize is 1), and stack chips.
  - Buttons:
    - "Visit site ↗" (`<a target=_blank rel=noreferrer>`) when `links.demo` exists
    - "Details" (`data-card={n}`, calls `openInspect(n)`) always
  - Screenshot: `images[0]`, or a "no site yet" placeholder.
  - Bars: `<button aria-label="Project {n+1}: {name}">`. Done bars are full, the current one fills with `calc((var(--h) * len - step) * 100%)`. Clicking goes to `goToStep(2, n)`.
  - Arrows: Prev and Next buttons with `goToStep(2, step∓1)`, disabled at the ends.
  - `onFocus` on any element inside slide n calls `goToStep(2, n)`. This is Review Focus 4.

- [ ] **Step 1: Write the failing tests** in `flight-sections.test.tsx`:
  - `it('Origin shows the six tech tiles and the line')`
  - `it('Projects shows the slide for the current step')`: set `{stop:2, step:3}` and expect slide 4 to have class `on` and the others `aria-hidden`.
  - `it('Details opens the inspect sheet; Visit site only with a demo link')`
  - `it('a bar and the arrows go to that step')`: mock `goToStep`.
  - `it('focusing a later slide scrolls to its step')`: focus slide 4's Details button and expect `goToStep(2, 3)`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/flight-sections.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement the components and CSS. Port the mockup's `.origin`, `.tech`, `.tile`, `.slide`, `.shot`, `.bars` and `.arrows` rules under `.flight`, with theme variables. Portrait follows spec 5.6. Reduced motion turns off the transitions.
- [ ] **Step 4:** Run the same tests and `npx tsc -b`. Expected: PASS. In the browser pane, check stops 1 and 2 at 1440×900, at 390×844, and in daylight.
- [ ] **Step 5:** Commit `feat: Origin and Projects full-page sections`.

### Task 6: Experience section

**Files:**
- Modify: `src/flight/panels/ExperiencePanel.tsx`, `src/flight/flight.css`
- Test: `tests/unit/flight-sections.test.tsx`

**Interfaces:**
- Consumes: `ExperienceItem.kind`, `getUI().step`, `goToStep`.
- Produces:
  - Local `tab` state, `'work' | 'lead'`, defaulting to `'work'`. Tab buttons have `aria-pressed` and read "Work (4)" and "Leadership (6)".
  - `lit = min(step, list.length - 1)`.
  - Left column: the kicker, tabs, the outlined year (`/\d{4}/` from the lit role's `dates`, keyed so it re-runs the roll-up) and `role · org` of the lit role.
  - Right column: role cards on a vertical line. Each shows dates, role, org and summary. `.on` is the lit one.
  - The column is translated so the lit card sits at about 35% of the viewport height.
  - Focusing a card calls `goToStep(3, i)`.

- [ ] **Step 1: Write the failing tests**:
  - `it('step picks the lit role and its year')`: set `{stop:3, step:2}`, expect the Work tab's third card to have `.on` and the year to read `2022`.
  - `it('Leadership tab clamps nothing and shows 6 cards; Work clamps step 5 to the last')`
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. Port the mockup's `.xp` rules, without the inner scrollbar.
- [ ] **Step 4:** Run the tests and `npx tsc -b`. Expected: PASS. In the browser, the XP bar Core fills as you scroll through the roles.
- [ ] **Step 5:** Commit `feat: Experience year-by-year section`.

### Task 7: Honours section

**Files:**
- Modify: `src/flight/panels/HonoursPanel.tsx`, `src/flight/flight.css`
- Test: `tests/unit/flight-sections.test.tsx`

**Interfaces:**
- Consumes: `honourStats`, `Honour.card/label`, `getUI().step`.
- Produces:
  - Step 0, the stats row:
    - `{champs}` "Championships"
    - "Top 12" "PH Startup Week"
    - `{awards}` "Awards"
    - `{certs}` "Trainings & certs"
  - The numbers count up over 900 ms ease-out each time `stop` becomes 4 (final numbers under reduced motion).
  - Then the 4 big and 4 small flip cards. Each is a `<button>` with the front showing `label` and `title`, and the back showing `issuer` and `note`. A card flips on hover, focus and click.
  - Step 1 slides the first screen up. It shows the honours without a `card`, other than the certifications entry, as a list, then "Trainings & certifications" with `note.split('; ')` in two columns.

- [ ] **Step 1: Write the failing tests**:
  - `it('shows the stats from content and eight flip cards on step 0')`
  - `it('step 1 shows the remaining honours and 14 certificates')`
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. Port the mockup's `.stats`, `.flip` and `.face` rules. Under reduced motion, use `.flip .back { position: static; transform: none }`.
- [ ] **Step 4:** Run the tests and `npx tsc -b`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: Honours stats and flip cards`.

### Task 8: Contact (flight and flat)

**Files:**
- Create: `src/components/ContactLinks.tsx`
- Modify: `src/flight/panels/ContactPanel.tsx`, `src/chapters/Contact.tsx`, `src/index.css` (shared styles, because the flat page has no flight.css)
- Test: `tests/unit/contact-links.test.tsx` (new)

**Interfaces:**
- Consumes: `SocialIcon` (Task 5), `content.contact`.
- Produces: `export default function ContactLinks()`. Shared by the flight and the flat page.
  - Email box (`display: inline-flex`, fitted to the text, with padding `12px 6px 12px 16px` on the address).
  - An icon-only copy button, `aria-label="Copy email"`.
  - Five round icons, in order: phone (button, `aria-label="Copy phone number +63 995 543 6453"`, tooltip "+63 995 543 6453 · click to copy"), LinkedIn, Facebook, GitHub, Discord. The last four are `<a target=_blank rel=noreferrer aria-label=…>`. Tooltips sit below.
  - Copying:
    - Success: `navigator.clipboard.writeText`. Show the check icon with the `.ok` style for 1500 ms. A polite `aria-live` region says "Email copied" or "Phone number copied".
    - Fallback when the clipboard is missing or rejects: select the address text and say "Press Ctrl+C to copy".
  - `ContactPanel`:
    - kicker
    - `<h2>Let's build something that ships.</h2>`
    - `c.blurb`
    - `<ContactLinks/>`
    - Resume button only if `c.resume`
    - `<Signature/>` on the right half
  - The flat `Contact.tsx` uses `<ContactLinks/>` in place of its link list, and keeps the Resume link conditional.

- [ ] **Step 1: Write the failing tests** in `contact-links.test.tsx`:
  - `it('copies the email and announces it')`: mock `clipboard.writeText` resolving. Expect it called with `'roj.laguna@gmail.com'` and the live text "Email copied".
  - `it('phone copies +639955436453')`
  - `it('falls back to selecting the text when the clipboard is missing')`: this is Review Focus 5.
  - `it('icons are in order phone, LinkedIn, Facebook, GitHub, Discord with the right hrefs')`
- [ ] **Step 2:** Run `npx vitest run tests/unit/contact-links.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement. Port the mockup's `.field` and `.soc` rules into `src/index.css` with theme variables.
- [ ] **Step 4:** Run the tests and `npx tsc -b`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: Contact email box, copy and social icons`.

### Task 9: Beyond the office, option A

**Files:**
- Modify: `src/components/BeyondLayer.tsx`, `src/index.css` (`.beyond*` rules near line 97)
- Test: `tests/unit/beyond-layer.test.tsx`

**Interfaces:**
- Consumes: `BeyondIcon` (Task 5).
- Produces:
  - Dialog behaviour unchanged: focus trap, Escape, Close, outside click, scroll lock, return focus.
  - Inside:
    - header with the kicker "Off the clock", the `<h2 id="beyond-title">Beyond the office</h2>` and Close
    - five `.pan` regions. Each has a `<button aria-expanded>` holding the icon, the heading and "{n} things", and its `<ul>` of items.
  - Open state:
    - state `open` (index), default 0
    - opens on hover, click and focus of the button
    - the open panel has `flex-grow: 3.4; min-width: 280px`
    - closed panels show the name with `writing-mode: vertical-rl; rotate: 180deg` and hide the count and list
  - An item starting with `https://` renders as `<a class="pill">`. The label is "My Spotify ↗" when the host is `open.spotify.com`, otherwise hostname + " ↗".
  - Portrait stacks the panels vertically, unrotated, with the open one expanding down.
  - Reduced motion: no flex transition.

- [ ] **Step 1: Update and write the tests**:
  - Keep the focus-trap and Escape tests.
  - `it('Volunteering starts open; focusing Music opens it')`: check `aria-expanded`.
  - `it('the Spotify item is a My Spotify link')`
  - The Tab-wrap test's last focusable is now the last panel button, or the open list's link if that is later in the DOM.
- [ ] **Step 2:** Run `npx vitest run tests/unit/beyond-layer.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement. Port the mockup's `.acc` and `.pan` rules.
- [ ] **Step 4:** Run the tests and `npx tsc -b`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: Beyond the office opens as wide panels`.

### Task 10: e2e and full gate

**Files:**
- Modify: `tests/e2e/flight.spec.ts`, `flight-readability.spec.ts`, `flight-interactions.spec.ts`, `nav.spec.ts`, `contrast.spec.ts`, `content.spec.ts`, `beyond.spec.ts`, `flight-beyond.spec.ts`, `inspect.spec.ts`, `fixtures/realistic.ts` (as needed)

**Interfaces:**
- Consumes: everything above.
- Test changes:
  - Delete: the "chip React" test, the "role expands its detail" test, "desktop panels keep the spike scale", and the per-resize "panel inside the viewport" test.
  - Add `flight.spec`, `test('each stop shows its section full width with unscaled text')`. At 1440×900 and 390×844, for keys 1–5:
    - the section's bounding box covers the viewport width minus the padding
    - `getComputedStyle(h2).transform` is `none`
    - the Core's projected box (from the existing dev hook used by the hero nav test) does not overlap the section's text column
  - Add `flight-interactions`, `test('Projects: scrolling steps through the slides, bars jump, Details opens the sheet')`.
  - Add `test('Experience: scrolling lights the next role and changes the year')`.
  - `nav.spec`: keys 1–5 land with the step at 0.
  - `contrast.spec`: run on every section in both themes.
  - Readability tests: text ≥ 12 px and targets ≥ 44 px per section in portrait.

- [ ] **Step 1:** Update the specs as listed.
- [ ] **Step 2:** Run `npx playwright test`. Expected: PASS. Fix the product code, not the assertions, where a check finds a real problem.
- [ ] **Step 3:** Run `npm run build`. Expected: PASS, covering the content check, vitest, tsc, the vite build and the bundle tests.
- [ ] **Step 4:** Commit `test: e2e for full-page sections`.
