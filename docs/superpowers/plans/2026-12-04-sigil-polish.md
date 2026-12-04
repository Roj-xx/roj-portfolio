# Sigil polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development.

**Goal:** Follow-up to the sigil flythrough: hide the ink line until the first input, move the hero nav markers/labels off the sigil, replace the triangle facet with a spearhead, and clear review leftovers.

**Spec:** docs/superpowers/specs/2026-12-04-sigil-flythrough-design.md (unchanged); owner requests of 2026-12-04 (items 1-4; items 5-6 are discussion only, no code).

## Global Constraints
- Three stays out of the entry chunk (`npm run test:bundle`). No new dependencies. Reduced motion: no wipe/tilt/travel. Nothing spins or shakes. Contrast AA in both themes.

## Review Focus
- Hero nav labels never overlap the sigil at desktop (1440x900), laptop (1280x720) and phone (390x844) sizes.
- Ink line absent at load, appears after first wheel/key/touch/scroll; deep link (#stop) still shows it after first input.

### Task 1: Ink line gated on first input
**Files:** `src/flight/scene/InkRoute.tsx`, `tests/unit/ink-route.test.ts`
- [ ] Line hidden until first of keydown/wheel/touchmove/pointerdown/scroll; then grows in over 900 ms (instant under reduced motion). Add a test for the gate logic (extract a pure helper if needed).

### Task 2: Nav markers docked off the sigil + spearhead facet
**Files:** `src/flight/scene/Hero3D.tsx`, `src/flight/scene/sigil.ts`, `src/flight/flight.css`, tests
- [ ] Markers sit in the four screen corners beyond the sigil's span (drifting slightly), labels anchored outward (top markers label above, bottom below), tether leaves from the sigil edge, markers sway instead of spinning. `makeFacet()` is a spearhead prism. Verify in browser at the three sizes above; adjust the corner offsets if any label touches the sigil or goes off screen.

### Task 3: Cleanup and tests
**Files:** `src/flight/reveal.ts`, `PanelDriver.tsx`, `palette.ts`, tests
- [ ] Cached reducedMotion query; removed dead `.in` toggle and `pal.wire`. Fix the 4 failing unit tests this caused (flight-palette x2 expect `wire`; flight-wipe x2 mock matchMedia per test and now hit the cache: make the cache test-safe, e.g. re-read when matchMedia identity changes or expose a reset). Run lint, tsc, vitest, test:bundle, flight e2e.
