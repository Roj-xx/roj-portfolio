# Roj Portfolio: Fly-through redesign

Date: 2026-11-28 · Owner: Genroj Louise Laguna ("Roj") · Status: approved by Roj (2026-11-28)
Supersedes parts of `2026-11-28-portfolio-design.md` (named per section below). Everything not named there still holds: intent, the word "reliable", content model, fallbacks philosophy, quality bar, Vercel, deadline.

## 1. Why this change

Roj saw the built v1 and said scrolling "feels too boring… not interactive enough". They want depth: every scroll should feel like flying *into* the screen through debris, the Core should travel instead of sitting still, the background should feel like "another dimension, a virtual world", there should be real click interactions in the main content (not only easter eggs), and the site should feel like a story with lore, like a video game. A throwaway prototype (`spike/`) was built and iterated with Roj until they said "I'm getting the feel I want". **The prototype is the reference for feel; this document is the reference for scope.**

## 2. Goals, non-goals, anti-goals (changes only)

**New goals**
- Scrolling flies a camera forward along a curving route through a 3D world; chapter content floats in that world and you fly up to it, read it, and fly past it.
- The Core has a distinct form per stop and travels between them.
- A hero landing that impresses on first sight: the Core as the centrepiece, an orbiting debris belt, and four orbiting nav crystals that take you to each chapter.
- A light game-style story layer (chapter names, typed log lines, a hidden collectible) that frames the facts without replacing them.
- Clicks that do something visible in every chapter.

**Changed anti-goal (Roj's decision):** the old spec said "the name and headline must render first". Roj chose a nameless hero: the first screen shows the Core and "Touch the Core." The name appears at the first stop (Origin), one scroll or one click away. The name stays in `<title>`, meta tags and the DOM `<h1>`.

**Still anti-goals:** a recruiter can't reach projects or the resume within one or two clicks; a blank first screen while 3D boots; looking like a specific game's UI; neon-on-dark template look; motion that blocks reading; camera motion that makes people queasy.

## 3. What was decided with Roj (from the prototype)

### 3.1 Route and camera (replaces old 5.6)
- Five stops in order: **0 Hero, 1 Origin, 2 Projects, 3 Experience, 4 Contact**. Each stop has a position and a heading; the route between stops is a smooth curve, so the flight banks left/right and climbs/dives (Roj: "I don't want it to fly straight through").
- Native page scroll drives a path parameter. Scroll is never hijacked or locked (except while the inspect view is open). Lenis smoothing stays. The camera eases between stops (slow near a stop, fast between), and speed shows as debris streaks and a slight field-of-view widening.
- On load the camera warps in from far back to the hero stop.
- **The camera and text never follow the cursor** (Roj found it nauseating). Only debris reacts to the pointer (it parts around it).
- Nav (rail on the right with the four chapter names) and keys **1–4** fly to a chapter; **0** or the rail's top returns to the hero.

### 3.2 Panels in the world (replaces old 5.1 layout)
- Each chapter's content is a panel placed in the world at its stop, beside the Core. Panels are **real DOM** (crisp, selectable, accessible), positioned every frame by projecting their world position to the screen and scaling by depth. They always face the viewer squarely (no tilt).
- Panels fade in from the distance, reveal their children in a short stagger when the camera is close, and fade out as the camera passes them.
- Phones (portrait): panels centre and the Core rides above them; panels shrink to fit the screen width.
- Project cards keep a subtle hover tilt (±6°) with a light glare. Nothing else tilts.

### 3.3 The Core (replaces old 5.2)
One material for every form (lilac crystal, clearcoat, glowing edges); **only the shape changes** (Roj asked for consistent colour):

| Stop | Form | Signature effect |
|---|---|---|
| 0 Hero, 1 Origin — *The Spark* | rough, irregular stone shape | edge light breathes slowly |
| 2 Projects — *The Forge* | elongated sharp crystal | edges flicker hot; embers rise around it |
| 3 Experience — *The Guild* | simple faceted crystal | click splits it into one orbiting shard per role |
| 4 Contact — *The Signal* | many-faceted polished form | steady bright glow (**no pulsing ripple rings**: Roj said they hurt their eyes) |

- Changing form shrinks the old shape, grows the new one, with a pulse and a burst of light.
- The Core swoops between stops on an arc, so it travels a path, not a slide.
- A soft additive glow sprite sits behind it; it is bigger at the hero.

### 3.4 Hero (new)
- No name. Copy: kicker "Signal detected", title "Touch the Core.", hint "or scroll to begin · keys 1–4 jump". Plain HTML, present in the first paint.
- The Core is large at the centre. A tilted ring of debris (the belt) orbits it; every belt piece bursts on click and regrows.
- **Four nav crystals** orbit with the belt, larger and brighter than debris, each with a glow halo, a gentle pulse, a faint tether line to the Core, and an always-visible pill label ("I Origin", "II Projects", …). Hover grows the crystal and highlights its label; click flies to that chapter. Labels are real buttons (Tab/Enter work). Labels on the far side of the Core dim.
- Clicking the Core at the hero flashes it and flies to Origin.
- Portrait phones: the orbit and Core shrink to fit the width; labels clamp inside the screen.

### 3.5 Story layer (new)
| Stop | Story name | Log line (typed out in the bottom-left HUD on arrival) |
|---|---|---|
| 0 | The Core | Something is waiting at the centre. |
| I | The Spark | Every build starts as a rough stone. |
| II | The Forge | Each one was struck until it held. |
| III | The Guild | No one forges alone. |
| IV | The Signal | It holds. Send word. |

Panel kickers read "II · THE FORGE · PROJECTS". The rail and nav labels use the plain names. These lines are Claude's drafts; Roj may edit them with the rest of the copy.

### 3.6 Click interactions (new; replaces old 5.8 inspect behaviour)
1. **Project card → dock + inspect.** The camera flies up close to that card, then a full inspect sheet opens over the scene (role, team, stack, timeline, what I owned, outcome, screenshots, links). Esc, Back button or clicking outside closes it and flies back. Focus moves to the close button and returns to the card; scroll is locked while open.
2. **Skill chip (Origin) → evidence.** The chip toggles on, a light streaks from Origin down the route toward the Forge, and a line lists the projects that used the skill; each is a link that flies to Projects and opens that project. In Projects, cards that don't use the selected skill dim.
3. **Core (Experience) → Guild split.** Clicking the Core, or a role in the list, splits it into one orbiting shard per role; clicking a shard or role expands that role's detail and enlarges its shard.
4. **Debris → burst.** Any debris piece bursts into sparks and regrows a few seconds later.
5. **Resume → flash.** The Core flashes with a shockwave as the download starts (the download is never delayed).
6. **Hidden shards (collectible).** One small gold shard floats near each chapter's stop (names: Grit, Craft, Trust, Resolve). Click: gold spark burst + toast "Shard of Grit found". It hops, spins and flies to the Core trailing gold. Arrival: gold flash, gold shockwave, spark burst, slight FOV kick, toast "The Core absorbs Grit · 1/4", HUD diamond pops. Absorbed shards keep orbiting the Core as gold satellites. All four: satellites spiral in, big flash, the Core turns white-gold with a halo, toast "All four shards found. The Core is whole." State lasts for the visit only.
7. Cursor: a ring that lags behind the pointer and grows over anything clickable (desktop only).

### 3.7 The world (replaces the old flat dusk background)
Dusk fog (`#15121f`), a star field that follows the camera, thin rings (gates) placed along the route that you fly through, faint low-poly wireframe spheres off to the sides (20-sided, about 12 of them), and debris scattered around the whole route (about 420 pieces on desktop, 120 on phones; the hero belt adds 80 / 45). Depth comes from fog and light, not neon.

## 4. Constraints and budgets
- Desktop target 60 fps; the prototype held ~100 fps on Roj's PC at these counts. Phone target: smooth scroll on a mid-range phone; counts and pixel ratio drop on the lite tier.
- three.js, R3F and the world code stay out of the initial JS chunk. The hero copy, rail and skip link are HTML and paint first; a static Core silhouette shows until the 3D is ready, then the warp-in plays.
- **Every device starts the 3D at window `load`** (capped: at most 3 s after mount, so a stalled subresource can't hold it back), not on an idle gate (old Task 9 ruling), because the 3D is now the navigation; the chunk never counts toward LCP, which stays the hero title (rulings R17/R18). The 8 s ready timer starts when the scene mount begins, not at page start, so it measures chunk download and GPU init only. Until ready, the silhouette sits where the 3D Core will appear and the skip link flies to Origin. Cost: higher main-thread time on phones just after load.
- Known library warning: React Three Fiber 9.8.2 constructs a deprecated `THREE.Clock`, so three 0.187 logs a deprecation warning. Harmless; nothing to fix on our side until R3F updates.

## 5. Fallbacks and accessibility (extends old 5.7)
- **Reduced motion or no WebGL:** the already-built flat v1 page (chapter sections, existing components) is shown instead of the flight. No camera motion at all.
- DOM order is the reading order: hero copy, rail, then the four chapter panels. Panels that are not the current stop are `inert` and hidden from assistive tech, so Tab never lands on invisible content; moving to a chapter (scroll, rail, key, nav crystal) makes its panel active.
- Everything in the main content is reachable by keyboard: rail, nav labels, skill chips, project cards, roles, links, inspect sheet. Debris bursts and hidden shards are pointer-only extras.
- Text contrast over the world stays WCAG AA (panels have a dark translucent backing).
- Resume and Projects stay one click from anywhere (rail; hero nav crystals).

## 6. Content changes
`src/content.ts` keeps its shape and gains: the story table (3.5), the shard names, and the per-chapter Core form is code, not content. Origin must also fit `about` and `howIBuild`; the builder decides how (e.g. a collapsible "How I build" line), as long as the panel fits a laptop screen without inner scrolling. Projects must handle 4–6 cards.

## 7. Approaches considered
| Option | Trade-off | Decision |
|---|---|---|
| A. Normal page layers over a 3D flight | Cheapest, most readable, but text is not "in" the world | Rejected by Roj |
| **B. Content placed in the 3D world** | Most immersive; harder for readability, phones and accessibility | **Picked by Roj** |
| B1. drei `<Html transform>` | Built-in, but dropped panels on mount in the prototype (React root unmount race) | Rejected |
| B2. Text drawn in WebGL | Blurry at angles, inaccessible | Rejected |
| **B3. Own projector: DOM panels positioned from world space each frame** | Small, crisp, accessible; worked in the prototype | **Claude's call** |

## 8. Timeline
Live by **2026-12-12** still holds; Roj's content still due ~2026-12-08. This rework replaces most of the scene and scroll work from old Tasks 6–9 and 11, so the build must reuse what exists (content model, theme store, quality tiers, flat chapters as fallback, tests, build gate) and move the prototype's code into the app properly. If time runs short, cut in this order: hidden shards → skill streak → debris click bursts. The flight, panels, Core forms, hero, inspect and fallbacks are must-ship.

## 9. Left to the builder
- File/module layout for the world code, and how the scene and DOM share state.
- Exact numbers: stop positions/headings, easing rates, counts per tier, timings, as long as the prototype's feel is kept.
- How to fit Origin's longer copy and 4–6 project cards.
- Tests: what to unit-test (path maths, projector, store) and what to cover in Playwright (keyboard path, inspect open/close, fallback page).
- Whether to delete `spike/` once the real build matches it.

## 10. Claude's calls from the builder check
- **Skill → project link:** a project "uses" a skill when one of its `stack` entries equals a skill item (case-insensitive). The content check fails the build if any `stack` entry isn't listed in `skills`, so a typo in Roj's content is caught, not silently unmatched. No new content field.
- **Guild shard count:** one shard per experience entry, capped at 6 (extra entries still list, without a shard). With a single entry, clicking the Core pulses instead of splitting.
- **Fallback triggers:** reduced motion, no WebGL, a lost WebGL context, or the 3D not ready within 8 s → the flat v1 page (mid-session switch keeps the current chapter). The flat page shows a small "Try the 3D version" link so a reduced-motion visitor can opt in.
- **Route numbers:** copy the prototype's values as the starting point (five stops, positions/headings, easing rates, ~880vh scroll, counts per tier); tune only if a test or Roj says so.
- **History and links:** no history entries for the inspect sheet; its close button is labelled "Close" (Esc and clicking outside also close). The URL hash tracks the current chapter (`#origin`, `#projects`, …) with `replaceState`, so links to a chapter work; no per-project deep links in v1.
- **Touch:** cursor ring, card tilt and debris-parting are pointer-only. Touch gets tap bursts, tap-to-inspect and tappable nav labels (min 44 px targets). Scroll is locked while docked, so momentum can't fight the dock.
- **Existing code:** the flat fallback is the existing v1 page, unchanged, including its popover/bottom-sheet inspect panel. In flight mode, the new world code replaces `CoreScene`/`CoreStage`, the rail replaces `Nav`, and the projector replaces `useScrollT`-driven layout. Content, theme store, quality tiers, build gate and tests are reused.

## 11. Roj's answer: daylight world
**Roj chose to build a daylight version of the flight.** The existing theme toggle (dark by default, `data-theme`) switches the whole world, not just the page:
- **Sky:** pale fog and background from the daylight tokens (`--bg #e9eff6`, sky `#dfe8f4`); stars hidden or very faint.
- **Core:** clear glass in sunlight (transmission/refraction look), same shapes per stop, edge light in the daylight accent (`#5836c9`).
- **Debris, belt, nav crystals, gates, wireframe spheres:** darker indigo/slate so they read against a pale sky.
- **Light effects:** additive glows vanish on a pale sky, so in daylight glows, sparks, shockwaves and trails use normal blending with stronger colour; gold stays gold but deeper (`#c98a1a`-ish) for contrast.
- **Panels and HUD:** light translucent backing with dark text; WCAG AA checked in both themes.
- Switching theme crossfades the world over ~0.6 s; no reload, no camera change.
- Cost: about 2–3 extra days of the remaining 14. It is must-ship (Roj's call). If time runs short, the existing cut order (§8) applies first.
