# Sigil forms, Honours stop and "Beyond the office" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The sigil breaks apart and re-forms into a panel-themed object at every stop, a new Honours stop is added, and a hidden "Beyond the office" layer opens from the sigil.

**Architecture:** The Core stops cross-fading four extruded copies. It becomes the sigil's own parts (`makeSigil()` returns 24 prism parts: the cross plus letter segments), each part a mesh whose transform is interpolated between per-form target layouts held in a pure data file (no three import). Between two stops the parts scatter (offset by a per-part hash, peaking mid-transition) and settle into the next layout, driven by `shared.c`, so it scrubs both ways. The route gains one stop (Honours, between Experience and Contact).

**Tech Stack:** React 19, three, @react-three/fiber, Vitest, Playwright. No new dependencies.

**Spec:** docs/superpowers/specs/2026-12-04-sigil-forms-design.md (binding). Also the flythrough spec 2026-12-04-sigil-flythrough-design.md.

## Global Constraints
- Forms (final, Roj's): hero = whole mark; Origin = open tome (cross as spine, letters as pages); Projects = anvil; Experience = XP bar that fills as you scroll through roles; Honours = trophy cup; Contact = wax seal stamped with the mark, then the full sigil signs off.
- Forms are arrangements of the existing 24 sigil parts only: no new meshes per form. Smooth shading (no wire/edge lines, no flatShading) on the Core and its forms, like the hero (`toCreasedNormals`, 45° crease; see `src/flight/scene/shards.ts`).
- Honours content is placeholder, every string starting `TBD` (blocks `build:prod` like the rest). Layer content placeholders too. Never invent awards.
- Easter egg is a real button + dialog: focus trap, Escape closes, focus returns, accessible name; also opens by typing `roj` (existing `src/easterEggs.ts`). Hint: at Contact the sigil pulses slowly and after 4 s idle a faint line "there's more of me" appears near it, once per visit. Layer has five categories: Volunteering, Music, Games, Sports, Stories. No audio or embeds; links only.
- Route: Contact stays last; keys 1-5, rail, nav, HUD, `#hash` routing, `STOPS`, `FORM_OF`, hero nav markers (5 markers now, still never overlapping the sigil, on screen at 1440x900, 1280x720, 390x844, 360x740) all stay consistent.
- Three stays out of the entry chunk (`npm run test:bundle`); layouts data and `content.ts` have no three import. Reduced motion: no scatter travel, forms swap instantly. Lite tier: same parts, no extra effects. Nothing spins or shakes; sway stays bounded. AA contrast in both themes. Flat page still carries all content (Honours panel, and the layer opened by `roj` or the header sigil).
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Never commit `.claude/`, `.playwright-mcp/`, `.superpowers/`.

## Review Focus
- Scrubbing back and forth across every stop never leaves a stray or missing part (each of the 24 parts is always in exactly one place per layout).
- Deep link `#honours` and key `5` land on Honours; `#contact` still reaches Contact, now stop 5 (hero 0, Origin 1, Projects 2, Experience 3, Honours 4, Contact 5); key `4` now means Honours and `5` Contact; tests updated.
- Opening/closing the layer by keyboard only; focus restored; page scroll locked while open; reduced motion respected.
- Experience role shards (`SHARDS`, `split`) and the relic/satellite logic still work now that the Core has no per-form groups.
- Phone: forms fit the portrait `coreSpot` and don't collide with panel text.

### Task 1: Honours stop
**Files:** `src/chapters.ts`, `src/flight/route.ts`, `src/content.ts`, `src/flight/panels/HonoursPanel.tsx` (new), `src/flight/panels/Panel.tsx`, `src/flight/Flight.tsx`, `src/flight/Rail.tsx`, `src/flight/store.ts`/scrollDriver as needed, `src/flight/scene/Hero3D.tsx`, `src/flight/route.ts` (`navCorner`/`navSpan`), `src/FlatPage.tsx`, `src/chapters/Honours.tsx` (new), `src/components/Nav.tsx`, `src/flight/scene/forms.ts` (`FORM_OF` length), tests and e2e.
**Interfaces:** Produces `ChapterId` gains `'honours'` (order origin, projects, experience, honours, contact; numerals I-V); `content.honours: { title: string; issuer: string; year: string; note: string }[]` (TBD placeholders, 3 entries); `STOPS` has 6 entries (new stop between 3 and 4, positioned along the existing route with a clear turn); `relics` unchanged.
- [ ] Add the stop, panel (flight) and chapter (flat page), keys 1-5, rail and nav entries, hash `#honours`.
- [ ] Hero nav markers: 5 markers (four corners plus one below the sigil); extend `navCorner`/`navSpan` and the placement e2e to 5 labels; keep clear of hero copy and hint.
- [ ] Update every test and e2e that assumes 4 chapters or `/^[1-4]$/`. Run lint, `tsc -b`, vitest, `test:bundle`, flight e2e (`--workers=1`).

### Task 2: Part-morph engine (Core rebuilt from the sigil's parts)
**Files:** `src/flight/formLayouts.ts` (new, pure data), `src/flight/scene/Core.tsx`, `src/flight/scene/forms.ts`, `tests/unit/form-layouts.test.ts` (new).
**Interfaces:** Produces `FormId = 'whole' | 'tome' | 'anvil' | 'xp' | 'trophy' | 'seal'`; `FORM_OF: FormId[]` indexed by stop; `type PartPose = { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }`; `LAYOUTS: Record<FormId, PartPose[]>` (24 poses each, index = `makeSigil()` part index); pure `poseAt(form: FormId, k: number): PartPose`, `scatter(k: number, amount: number): [number, number, number]` (deterministic per-part hash) and `blend(a: PartPose, b: PartPose, u: number, scatterAmt: number, k: number): PartPose` in `src/flight/formMorph.ts`.
- [ ] Failing tests first: every layout has exactly 24 poses with finite numbers; `blend` returns `a` at u=0 and `b` at u=1 with zero scatter at both ends and peak mid; scatter deterministic.
- [ ] Core renders the 24 parts as meshes (smooth creased normals, copper material as now), poses lerped each frame from `shared.c` (current stop's form → next stop's form over the existing eased stop transition), reduced motion = instant. Only `whole` and `seal` layouts need real shapes in this task (whole = identity pose; seal = round disc from the cross + letters ring); other forms may temporarily alias `whole`. Remove the 4 cross-faded form groups, edge lines, `pres`. Keep glow, light, shock rings, embers, role shards, satellites and `onCore` behaviour working.
- [ ] Browser check at stops 0-5 both directions (scrub forward and back), both themes, no stray parts; lint, tsc, vitest, test:bundle, flight e2e.

### Task 3: Origin tome and Projects anvil
**Files:** `src/flight/formLayouts.ts`, tests.
- [ ] Author the `tome` layout (cross as spine, letter parts fanned as open pages) and `anvil` layout (cross as the waist/horn, letters as face and base). Add sanity tests (bounding box within the Core's panel-safe region; no two parts identical pose). Iterate in a browser on desktop and phone (390x844) until each reads clearly as its object; screenshots in the workspace `shots/`.
- [ ] Re-use the forge embers at Projects only if still wanted; they must not cover the anvil.

### Task 4: Experience XP bar and Honours trophy
**Files:** `src/flight/formLayouts.ts`, `src/flight/scene/Core.tsx`, tests.
- [ ] `xp` layout: a horizontal bar of parts whose filled portion grows with scroll through the Experience panel (`shared.c` fraction between stop 3 and stop 3.9; filled parts tinted gold via per-part colour/emissive); must coexist with the role shards (`SHARDS`, `split`): keep them readable. `trophy` layout: cup, stem, base from parts. Browser verify both themes and phone.

### Task 5: "Beyond the office" layer
**Files:** `src/content.ts` (`beyond: { volunteering, music, games, sports, stories }`, each `{ heading: string; items: string[] }`, TBD placeholders), `src/components/BeyondLayer.tsx` (new), `src/flight/Flight.tsx`, `src/flight/panels/ContactPanel.tsx`, `src/FlatPage.tsx`, `src/easterEggs.ts`, `src/flight/flight.css`, tests/e2e.
- [ ] Dialog (`role="dialog"`, `aria-modal`, labelled), five cards revealed with the existing reveal style, focus trap, Escape, focus return, scroll lock; opens from clicking the Core at the Contact stop, typing `roj`, and the flat page header sigil. Unit test for open/close/focus; e2e for the `roj` path.
- [ ] Hint: sigil pulse at Contact plus the 4 s whisper line (`sessionStorage` once per visit; skip under reduced motion: static line only).

### Task 6: Phone Core placement
**Files:** `src/flight/route.ts` (`coreSpot`, portrait branch), `src/flight/scene/Core.tsx`, tests, e2e as needed.
- [ ] At 390x844 and 360x740 every form (tome, anvil, xp, trophy, seal, whole) currently sits behind the chapter panel (portrait Core ~110px below the panel's top, clear band above the panel only ~70px). Make the portrait Core smaller and higher for stops 1+ so each form is fully visible in the band above the panel (or otherwise clear of panel text), scaling shard/satellite/ember orbit radii to match. Verify all six stops, both themes, scrub both ways; add a unit test pinning the portrait placement constants.

### Task 7: Cleanup and whole-branch verification
- [ ] Update e2e, contrast and copy (story list in `content.story` gets a sixth beat for Honours; HUD log lines match the new forms); lint, `tsc -b`, vitest, `test:bundle`, flight e2e with `--workers=1`, a browser pass at all stops both themes and phone, screenshots. Fix what you find.
