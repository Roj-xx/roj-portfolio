# Roj Portfolio: Guild hall redesign

Date: 2026-12-04 · Owner: Genroj Louise Laguna ("Roj") · Status: direction and look approved by Roj (2026-12-04, from the mock-up and the generated reference image)
Supersedes the world, Core, hero and chapter set of `2026-11-28-flythrough-design.md`. Still holds from it: native scroll + Lenis drives a path parameter; the flat page is the fallback; the 3D scene mounts after window load (≤ 3 s); panels are real DOM projected from world space; reduced-motion and a11y rules; quality bar; relic mechanic.

## 1. Why

Roj found the crystal-galaxy theme too common and wants something unique to them. They chose a "virtual room": a small, warm guild hall at night where they are the party leader and the work is the loot. Fits their `about` (main programmer who leads and ships; Dota 2, Roblox, Souls-likes and story RPGs). Reference image: a cutaway diorama (two walls and a floor) with a stone hearth centred on the back wall, a quest board left, a six-slot armory right with a shelf below it, a roster table and a "PARTY SLOT OPEN" sign in front.

## 2. Feel (binding)

- Calm, proud, lived-in. The hearth is the only strong light; the rest falls off into charcoal. Palette: charcoal, deep brown wood, stone grey, ember orange, parchment cream; ONE gold (shipped-work stamps, the board frame, found trinkets). No purple, neon, galaxy or crystal motifs.
- Voice: short, dry, self-assured log lines. Playful at the edges, plain wherever a recruiter needs facts.
- Take the genre, never a brand: no band, game or studio marks, no fan art, no lyrics, no third-party audio.
- Two worlds, same room: **Hearth** (night, default) and **Dawn** (pale window light, hearth reduced to embers). The existing theme toggle switches them.

## 3. Structure

Stops (scroll, rail, keys **0-5**, URL hash):

| Stop | Chapter id | Place | Content |
|---|---|---|---|
| 0 | (hero) | Hearth | Name, headline, one line "Main programmer · Lead · Ships", "Scroll to enter", Resume link |
| 1 | `quests` | Quest board | Projects: one parchment card per project; shipped = gold stamp |
| 2 | `roster` | Roster table | Experience |
| 3 | `armory` | Armory rack | Skills as a six-slot inventory (first six skills) plus the rest as a pack list; "used in" links stay |
| 4 | `offduty` | Off-duty corner (shelf, record, side-project bench) | About + How I build as a short character sheet, then games, music, side projects, orgs |
| 5 | `contact` | Party-slot sign | Email, GitHub, LinkedIn, Resume |

About is no longer its own chapter (it leads the Off duty panel). The old ids `origin` and `projects` no longer exist; old hashes simply land on the hero.

## 4. Depth and motion (hard requirement: it must feel like looking around a room)

- Real perspective camera (not isometric). Scroll moves it along a curved path through the room; at each stop it settles in front of a station. Near and far objects must visibly shift against each other as it travels.
- The camera aims slightly ahead of its travel direction (look-ahead), so it leans into turns.
- Idle sway: positional drift ≤ 0.06 units, period ≈ 7 s. Off under reduced motion.
- **The camera and text never follow the cursor** (Roj found cursor-driven camera nauseating, 2026-11-28). No mouse or device-tilt parallax. Only the lantern light and hover highlights follow the pointer.
- Hearth flicker moves shadows over walls and table. Embers drift in front of and behind objects. Fog falloff separates foreground, mid-ground and back wall. No blur or depth-of-field pass (no new dependency).
- Scroll never changes speed abruptly; nothing spins or shakes. Glow/flicker never exceeds 3 changes per second of luminance at a flashing amplitude (flicker is smooth noise, not strobing).
- Reduced motion: jump cuts between stops (no travel, no sway), static embers.
- Lite tier (phones, weak GPUs): no shadow maps, 40 embers, DPR ≤ 1.5. Camera path always stays.

## 5. Interaction

- Lantern cursor (fine pointers): a warm point light follows the pointer over room surfaces; whatever it lights and that is clickable gets a gold edge highlight. Touch: tap highlights, no light follow.
- Clicking the board card, an armory slot, the poster, etc. opens the same panels/inspect sheet as today.
- Four hidden trinkets (the relics Grit, Craft, Trust, Resolve) sit in the room. Collecting one flares the hearth; all four make it blaze gold for a moment (`whole`).
- Resume stays visible and one click away at every stop. The room is never required: the flat page carries all content.

## 6. Out of scope (YAGNI)

Free-roam or WASD, a character model, audio, a Dota-style map, per-project 3D props, depth-of-field, new dependencies, real photos. Content stays placeholder (`TBD …`) until Roj supplies it; the production build stays gated on TBD.
