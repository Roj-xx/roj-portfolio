# Roj Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-page, four-chapter scroll-story portfolio for Roj with a code-built 3D crystal ("The Core") that changes per chapter, inspectable project panels, a dark/daylight theme, and fallbacks for phones, reduced motion and no-WebGL.

**Architecture:** Vite + React SPA. Normal document scroll (Lenis-smoothed) with a `position: fixed` R3F canvas behind the content. The Core's look comes from one pure function of a scroll value `t ∈ [0,3]`. Pure logic (core state, quality tier, theme, key mapping, content checks) lives in small tested modules. Components stay thin.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lenis, three + @react-three/fiber + @react-three/drei, Vitest + Testing Library, Playwright + @axe-core/playwright. Install latest stable versions; don't pin from memory.

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-design.md`

## Global Constraints

- Display name **"Roj"** with **"Genroj Louise Laguna"** beneath it. Chapters in order: **I Origin, II Projects, III Experience, IV Contact**.
- Never copy a specific game's UI, terms or assets (Dota, Elden Ring, etc.). No colored glow halos as the main effect.
- Name, headline and nav render before the 3D. three/R3F/drei must **not** be in the initial JS chunk.
- **LCP under 2.5 s** on Lighthouse mobile. WCAG AA contrast in **both** themes. `prefers-reduced-motion` respected.
- No pinning, snapping or scroll-jacking on any device.
- No backend, CMS or analytics. Contact uses mailto and links. Content lives only in `src/content.ts`.
- Do not deploy publicly while any content field still contains `TBD`.
- Use Tailwind; React Bits / Motion Primitives components are copied into `src/components/ui/` when used, never installed as a black box.
- Use the installed skills while building: `design-taste-frontend` for visual work, `animate`/`choreograph` for motion, `web-design-guidelines` for review.
- No stock photos or other downloaded assets without Roj's explicit OK (design-taste-frontend tends to reach for them).
- Git: local repo, commit after each task, **never push** unless Roj asks.
- Deadline: v1 live by **2026-12-12**. Task 11 (v1.1) only if time remains.

## Review Focus

1. **Resizing across 768 px mid-session** (window resize, device rotation): the quality tier must update without a reload or a crash. → test in Task 7.
2. **Number keys while a modifier is held or focus is in an editable field** (Ctrl+1 switches browser tabs): must not hijack. → test in Task 4.
3. **Very long project data** (long names, 10+ stack items, a long URL): the inspect panel must wrap and stay inside the viewport. → test in Task 6.
4. **WebGL context lost** (GPU reset, many tabs): fall back to the silhouette instead of a black or blank box. → test in Task 8.
5. **Deep link or back/forward with a hash** (`/#projects`): land on that chapter with the nav state correct. → test in Task 4.

---

## File Structure

```
index.html
src/
  main.tsx              app entry
  App.tsx               layout: Nav, chapters, CoreStage
  index.css             Tailwind + theme tokens (dark / daylight CSS vars)
  content.ts            ALL site content + types
  content.check.ts      findPlaceholders()
  chapters.ts           CHAPTERS, ChapterId, chapterForKey()
  theme.ts              resolveInitialTheme(), useTheme()
  quality.ts            getQualityTier(), useQualityTier()
  core/state.ts         CoreParams, CORE_KEYFRAMES, coreStateAt()
  core/CoreStage.tsx    fixed canvas host: lazy-loads scene, shows silhouette
  core/CoreScene.tsx    R3F scene (lazy chunk)
  core/Silhouette.tsx   CSS/SVG fallback + loading state
  hooks/useCurrentChapter.ts
  hooks/useScrollT.ts   scroll → t ∈ [0,3]
  components/Nav.tsx, ThemeToggle.tsx, InspectPanel.tsx, ProjectEntry.tsx
  chapters/Origin.tsx, Projects.tsx, Experience.tsx, Contact.tsx
  components/ui/        copied React Bits / Motion Primitives pieces
scripts/check-content.ts
tests/unit/*.test.ts(x)
tests/e2e/*.spec.ts
public/resume.pdf       (from Roj, Task 10)
```

---

### Task 1: Scaffold, tooling, repo

**Files:** Create the Vite project at the repo root, plus `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `tests/unit/smoke.test.ts` and `tests/e2e/smoke.spec.ts`.

**Interfaces:** Produces the npm scripts `dev`, `build` (gated), `build:dev`, `test` (vitest run), `e2e` (playwright test) and `preview`.

- [ ] **Step 1:** `git init`, then commit `docs/` first so the approved spec and plan are safe. **Never scaffold into the repo root**, because Vite may prompt to empty a non-empty folder. Scaffold into an empty scratch folder with `npm create vite@latest <scratch>/app -- --template react-ts`, then copy its files (not `node_modules`) into the repo root. Add `.superpowers/`, `node_modules/`, `dist/` and `test-results/` to `.gitignore`.
- [ ] **Step 2:** Install Tailwind v4 (`tailwindcss @tailwindcss/vite`), `motion`, `lenis`, `three @react-three/fiber @react-three/drei`, and dev dependencies `vitest jsdom @testing-library/react @testing-library/jest-dom @playwright/test @axe-core/playwright @types/three`. Run `npx playwright install chromium`.
- [ ] **Step 3:** Write `tests/unit/smoke.test.ts` (`expect(1+1).toBe(2)`) and `tests/e2e/smoke.spec.ts`, which loads `/` and expects the page title to contain `Roj`. Set `<title>Roj · Genroj Louise Laguna</title>`. Playwright `webServer` runs `npm run dev` on port 5173.
- [ ] **Step 4:** Run `npm test && npm run e2e`. Expected: both PASS.
- [ ] **Step 5:** Commit `chore: scaffold vite react ts with tailwind, vitest, playwright`.

### Task 2: Content model and placeholder gate

**Files:** Create `src/content.ts`, `src/content.check.ts`, `scripts/check-content.ts` and `tests/unit/content.test.ts`.

**Interfaces — Produces:**
```ts
export type Project = { id: string; name: string; oneLiner: string; role: string; teamSize: number;
  stack: string[]; timeline: string; owned: string; outcome: string;
  links: { repo?: string; demo?: string }; images: string[] };
export type ExperienceItem = { role: string; org: string; dates: string; summary: string };
export type Content = { name: 'Roj'; fullName: 'Genroj Louise Laguna'; headline: string; about: string;
  howIBuild: string; skills: { group: string; items: string[] }[]; projects: Project[];
  experience: ExperienceItem[]; contact: { email: string; github: string; linkedin: string; resume: string } };
export const content: Content;
export function findPlaceholders(value: unknown, path?: string): string[]; // dotted paths whose string contains "TBD"
export function findMissingFiles(c: Content, exists: (publicPath: string) => boolean): string[]; // contact.resume + every project.images path
```

- [ ] **Step 1:** Write tests: `findPlaceholders({a:'x', b:{c:'TBD name'}, d:['ok','TBD']})` equals `['b.c','d.1']`. `findPlaceholders({a:'fine'})` equals `[]`. `findMissingFiles(c, p => p !== '/resume.pdf')` returns `['/resume.pdf']` when the resume is missing and `[]` when everything exists. `content.projects.length` is between 4 and 6. Every project has a non-empty `role`, `stack.length > 0` and `teamSize >= 1`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement. Placeholder `content` has 5 projects whose strings start with `TBD`. Draft `headline`, `about` and `howIBuild` as real proposed copy for Roj to edit. `howIBuild` must state, in plain words, that Roj builds with AI and can explain every line that ships. `scripts/check-content.ts` prints the paths and exits 1 if `findPlaceholders(content)` or `findMissingFiles(content, p => existsSync('public'+p))` is non-empty. `build` = `tsx scripts/check-content.ts && vitest run && tsc -b && vite build`; `build:dev` = `vite build`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. `npm run build` is expected to FAIL listing the TBD paths (that's correct for now).
- [ ] **Step 5:** Commit `feat: typed content model with placeholder deploy gate`.

### Task 3: Theme (dark / daylight)

**Files:** Create `src/theme.ts`, `src/components/ThemeToggle.tsx` and `tests/unit/theme.test.ts`. Modify `src/index.css` and `index.html`.

**Interfaces — Produces:** `type Theme = 'dark' | 'light'`, `resolveInitialTheme(stored: string | null, prefersDark: boolean): Theme`, and `useTheme(): { theme: Theme; toggle(): void }`. It sets `document.documentElement.dataset.theme` and persists to `localStorage['theme']`.

- [ ] **Step 1:** Tests: `resolveInitialTheme('light', true)` → `'light'`; `(null, true)` → `'dark'`; `(null, false)` → `'light'`; `('garbage', false)` → `'light'`. Toggle test with Testing Library: clicking the button flips `data-theme` and writes localStorage. The button has `aria-label` "Switch to daylight" or "Switch to dark".
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Add an inline script in `index.html` that sets `data-theme` before first paint (no flash). In `index.css`, define the CSS vars `--bg --fg --muted --accent --line` for `[data-theme=dark]` (dusk violet to charcoal) and `[data-theme=light]` (daylight). Every fg/bg pair must reach ≥ 4.5:1 contrast. Set type tokens for a serif display face, sans body and mono stats; the builder picks the fonts using design-taste-frontend.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: dark/daylight theme with no-flash init`.

### Task 4: Chapters, nav, current chapter, keys, smooth scroll

**Files:** Create `src/chapters.ts`, `src/hooks/useCurrentChapter.ts`, `src/components/Nav.tsx`, `tests/unit/chapters.test.ts` and `tests/e2e/nav.spec.ts`. Modify `src/App.tsx`.

**Interfaces — Produces:**
```ts
export type ChapterId = 'origin' | 'projects' | 'experience' | 'contact';
export const CHAPTERS: { id: ChapterId; numeral: 'I'|'II'|'III'|'IV'; title: string }[];
export function chapterForKey(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; target: EventTarget | null }): ChapterId | null;
export function useCurrentChapter(): ChapterId; // IntersectionObserver on section[id], also reads location.hash on load
```
Each chapter is a `<section id={id}>`. The Nav shows all four chapters, marks the current one with `aria-current="true"`, and always includes "Projects" and a "Resume" link (`content.contact.resume`).

- [ ] **Step 1:** Unit tests: `'1'..'4'` map to the chapters in order. `'5'` → null. `ctrlKey`/`metaKey`/`altKey` true → null. A target of `<input>`, `<textarea>` or `[contenteditable]` → null. *(Review Focus #2)*
- [ ] **Step 2:** E2E tests: pressing `3` scrolls `#experience` into view and the nav item gets `aria-current`. Loading `/#projects` lands on Projects with nav state `projects`. Going back after pressing 2 then 4 restores the previous chapter, because keys push the hash. *(Review Focus #5)*
- [ ] **Step 3:** Run both test suites. Expected: FAIL.
- [ ] **Step 4:** Implement. Lenis on `window`, disabled when `matchMedia('(prefers-reduced-motion: reduce)')` matches. The key handler calls `lenis.scrollTo('#'+id)` (or `scrollIntoView` when Lenis is off) and `history.pushState` with the hash. Chapter bodies are stubs at this point.
- [ ] **Step 5:** Run both suites. Expected: PASS.
- [ ] **Step 6:** Commit `feat: chapter layout, nav, 1-4 keys, hash sync, lenis`.

### Task 5: Chapter content and hero entrance

**Files:** Create `src/chapters/Origin.tsx`, `Projects.tsx`, `Experience.tsx`, `Contact.tsx`, `src/components/ProjectEntry.tsx` and `tests/e2e/content.spec.ts`.

**Interfaces:** Consumes `content` (Task 2), `CHAPTERS` (Task 4) and `<InspectPanel>` (Task 6; render entries without it first). Produces `<ProjectEntry project onInspect={(id: string) => void} />`.

- [ ] **Step 1:** E2E tests: the `h1` text is `Roj` and `Genroj Louise Laguna` is visible. All `content.projects` names render. The Contact links have hrefs `mailto:<email>`, GitHub, LinkedIn and `/resume.pdf` with `download`. With JS-driven motion, the `h1` is visible within 1000 ms of `domcontentloaded`.
- [ ] **Step 2:** Run `npm run e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement with design-taste-frontend. Origin: name, headline, about, how-I-build, skills. Experience: a vertical timeline. The hero markup (name, full name, headline, nav) is also written as static HTML in `index.html`'s `#root`, so it paints before JS, and React replaces it with identical markup. **The `h1` is never hidden by the entrance**: animate only transform or clip-path on it, and stagger opacity only on the full name and headline. The entrance follows the `choreograph` skill and is skipped under reduced motion. Copy in a React Bits text-reveal only if it fits the mood.
- [ ] **Step 4:** Run `npm run e2e`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: chapter content and hero entrance`.

### Task 6: Inspect panel

**Files:** Create `src/components/InspectPanel.tsx`, `tests/unit/inspect.test.tsx` and `tests/e2e/inspect.spec.ts`. Modify `Projects.tsx`.

**Interfaces:** `<InspectPanel project: Project; mode: 'popover' | 'sheet'; open: boolean; onClose(): void; anchor?: HTMLElement | null />`. Mode is `'sheet'` when `(pointer: coarse)` or width < 768, else `'popover'`.

Content rows, in order: Role · Team size · Stack · Timeline · What I owned · Outcome · Links. Stats use mono numerals.

- [ ] **Step 1:** Unit tests: Esc calls `onClose`. The sheet has `role="dialog"` and `aria-modal="true"`, and Tab cycles focus inside it. The popover has no focus trap. All seven row labels render.
- [ ] **Step 2:** E2E tests: desktop hover opens the popover and a click outside closes it. In a 375×812 viewport, a tap opens the sheet, the close button closes it, and body scroll is locked while it's open. Keyboard: Tab to an entry opens its popover, and Esc closes it and returns focus to the entry. Long-data case: a project with a 120-character name, 14 stack items and a 200-character URL keeps the panel's bounding box inside the viewport at both 1280 and 375 widths. *(Review Focus #3)*
- [ ] **Step 3:** Run both suites. Expected: FAIL.
- [ ] **Step 4:** Implement. Use Motion for the open/close (scale and opacity from the anchor for the popover, slide-up for the sheet), following the `animate` skill. A Motion Primitives popover or dialog may be copied in as the base.
- [ ] **Step 5:** Run both suites. Expected: PASS.
- [ ] **Step 6:** Commit `feat: inspectable project panel (popover / bottom sheet)`.

### Task 7: Core state math and quality tier

**Files:** Create `src/core/state.ts`, `src/quality.ts`, `src/hooks/useScrollT.ts`, `tests/unit/core-state.test.ts` and `tests/unit/quality.test.ts`.

**Interfaces — Produces:**
```ts
export type CoreParams = { detail: number; roughness: number; transmission: number; light: number; spread: number };
export const CORE_KEYFRAMES: Record<ChapterId, CoreParams>;
// origin {0,.8,0,.4,0} projects {1,.15,.6,1,0} experience {1,.2,.6,.9,1} contact {1,.05,.9,1.2,0}
export function coreStateAt(t: number): CoreParams; // t = chapterIndex + progress within chapter, smoothstep between keyframes
export type QualityTier = 'full' | 'lite' | 'static' | 'none';
export function getQualityTier(i: { width: number; coarsePointer: boolean; webgl: boolean; reducedMotion: boolean }): QualityTier;
export function useQualityTier(): QualityTier; // re-evaluates on resize / media-query change
export function useScrollT(): MotionValue<number>; // from section offsets, so unequal chapter lengths work
```

- [ ] **Step 1:** Tests: `coreStateAt(0)` deep-equals the origin keyframe, `(1)` projects, `(3)` contact. `coreStateAt(0.5).roughness` is between .15 and .8. `(-2)` → origin, `(9)` → contact, `(NaN)` → origin. Tier: webgl false → `'none'` (beats everything), reducedMotion → `'static'`, width 375 → `'lite'`, coarsePointer at 1280 → `'lite'`, otherwise `'full'`. A hook test fires a resize from 1280 to 375 and the tier changes from `'full'` to `'lite'` with no remount. *(Review Focus #1)*
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Webgl detection tries `canvas.getContext('webgl2') || getContext('webgl')` once and caches the result.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: core keyframe interpolation and quality tiers`.

### Task 8: The Core: stage, lazy scene, fallbacks

**Files:** Create `src/core/CoreStage.tsx`, `CoreScene.tsx`, `Silhouette.tsx` and `tests/e2e/core.spec.ts`. Modify `App.tsx`.

**Interfaces:** Consumes `coreStateAt`, `useScrollT` and `useQualityTier` (Task 7), and `useTheme` (Task 3). `CoreScene` is the default export and is loaded with `React.lazy(() => import('./CoreScene'))`. It takes props `{ tier: 'full'|'lite'|'static'; theme: Theme; t: MotionValue<number>; onContextLost(): void }`.

Behaviour per spec 5.2 and 5.7:
- The faceted crystal is an icosahedron. `detail` drives facet count or sharpness, and the material uses `MeshPhysicalMaterial` roughness and transmission. When `spread > 0` it splits into shards orbiting a small center.
- Gentle idle rotation plus pointer tilt in `full` only. `lite` uses `dpr={[1,1.5]}`, fewer shards and no tilt. `static` renders the pose for the current chapter with `frameloop="demand"` and crossfades between chapters.
- Theme `light` swaps lighting and environment to daylight (clear glass). Theme `dark` uses a dim dusk.
- `<Silhouette>` shows while the chunk loads (fading out on ready), for tier `none`, and after `webglcontextlost`.

- [ ] **Step 1:** Build-output test (`tests/unit/bundle.test.ts`, runs after `vite build`): the entry chunk `dist/assets/index-*.js` does not contain `WebGLRenderer`. E2E tests: Launching with `--disable-webgl` shows `[data-testid=core-silhouette]` and no `canvas`. Under `emulateMedia({ reducedMotion: 'reduce' })` the canvas exists and two screenshots 500 ms apart are identical. Dispatching `WEBGL_lose_context.loseContext()` shows the silhouette. *(Review Focus #4)*
- [ ] **Step 2:** Run `npm run e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement. The canvas wrapper is `fixed inset-0 -z-10 pointer-events-none`, with pointer tilt read from `window`. **Body text never sits directly over the moving Core**: give text blocks a solid or scrim backing (theme `--bg` at ≥ 85% opacity), or keep the Core out from under body copy at each keyframe. In this task the shatter easter egg is **not** built (that's Task 11).
- [ ] **Step 4:** Run `npm run e2e`. Expected: PASS. Then look at it in a real browser at 1280 and 375 widths in both themes.
- [ ] **Step 5:** Commit `feat: the core 3D scene with lazy load and fallbacks`.

### Task 9: Quality bar

**Files:** Create `tests/e2e/a11y.spec.ts` and `scripts/lighthouse.mjs`. Modify `package.json`.

- [ ] **Step 1:** Write `a11y.spec.ts`: an axe scan with zero violations in both `data-theme` values, at 1280 and 375 widths, with an inspect panel open in one case.
- [ ] **Step 2:** Run `npm run e2e`. Fix the violations until it passes. axe can't judge text over WebGL, so also take screenshots at the brightest keyframe (Contact, `t=3`) in both themes and check the body-text contrast is ≥ 4.5:1 by sampling pixels behind the text.
- [ ] **Step 3:** Run `npm run build:dev && npm run preview`, then Lighthouse mobile on the preview URL (`npx lighthouse http://localhost:4173 --preset=perf --form-factor=mobile --quiet --output=json`). Expected: LCP < 2500 ms and accessibility ≥ 95. Fix until both pass.
- [ ] **Step 4:** Run the taste-skill gate (`node ~/.claude/skills/design-taste-frontend/scripts/gate.mjs --start http://localhost:4173/`) and fix the material findings. Run the `web-design-guidelines` review on `src/`.
- [ ] **Step 5:** Commit `chore: a11y, lighthouse and taste gate pass`.

### Task 10: Real content and deploy *(needs Roj, by about 2026-12-08)*

- [ ] **Step 1 (manual, Roj):** Send the project details, experience entries, `resume.pdf`, email, GitHub and LinkedIn links, and screenshots (spec §7).
- [ ] **Step 2:** Replace every `TBD` in `src/content.ts`, put screenshots in `public/projects/<id>/`, and put the resume at `public/resume.pdf`.
- [ ] **Step 3:** Run `npm run build`. Expected: the content check passes and the build succeeds. Rerun `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 4 (manual, Roj):** Create or sign in to a Vercel account and import the repo, or run `npx vercel` and approve the login in the browser. Claude can't do the sign-in. The build command is `npm run build` (set in vercel.json).
- [ ] **Step 5 (manual, Roj):** Check the live `*.vercel.app` URL on your own phone.
- [ ] **Step 6:** Commit `feat: real content for v1 launch`.

### Task 11 (v1.1, only if time remains): Easter eggs and polish

**Files:** Modify `CoreScene.tsx`. Create `src/easterEggs.ts` and `tests/unit/easter.test.ts`.

**Interfaces:** `registerClick(now: number): boolean` returns true on the 5th click within 2000 ms and then resets.

- [ ] **Step 1:** Tests: 5 clicks inside 2000 ms → true on the 5th. 4 clicks, a 2100 ms pause, then 1 more → false.
- [ ] **Step 2:** Implement the shatter (shards fly out, then calmly reassemble over about 1.2 s) in `full` and `lite` only. Add a one-line styled `console.log` greeting for developers. No other eggs without asking Roj.
- [ ] **Step 3:** Run `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 4:** Commit `feat: core shatter easter egg and console greeting`.
