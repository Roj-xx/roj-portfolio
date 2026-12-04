# Roj Portfolio: per-panel sigil forms, Honours stop, "Beyond the office" easter egg

Date: 2026-12-04 · Owner: Genroj Louise Laguna ("Roj") · Status: decisions below were made by Roj in conversation on 2026-12-04; anything marked *my call* is mine and can be overruled.
Builds on `2026-12-04-sigil-flythrough-design.md` (the sigil, ink line, reveal system, flat-page fallback and a11y rules all stay).

## 1. Why

Roj wants the sigil to feel alive across the journey: on every panel it should come apart and re-form into something that belongs to that panel (a trophy for awards, XP for experience, and so on). Roj also wants two new pieces of content: an awards and certifications stop, and a hidden personal layer showing who they are outside the office.

## 2. Decisions (Roj's)

- Forms are **panel-themed objects**, built from the sigil's own pieces (cross, R, O, J, X). Final list, each chosen by Roj on 2026-12-04:
  | Panel | Form |
  |---|---|
  | Hero | the whole mark |
  | Origin | an open tome (the cross as the spine, the letters as pages; the seed was dropped as too random) |
  | Projects | an anvil |
  | Experience | an XP bar that fills as you move through the roles |
  | Honours (new) | a trophy cup |
  | Contact | a wax seal stamped with the mark, then the full sigil signs off |
- The transition between forms is the sigil **breaking apart and re-forming**, driven by scroll like every other reveal (scrubs both ways).
- **Honours** is a new stop for awards and certifications. Content is **placeholder** (clearly marked TBD, gated like the rest of the site's placeholder content) until Roj supplies real entries. Nothing is invented.
- **"Beyond the office"** is a **hidden easter egg**, not a stop in the route or nav. It must be noticeable enough that visitors click it. Hint (Roj chose): at Contact the sigil gives a slow copper pulse and, after a few seconds idle, a faint line ("there's more of me") appears near it. Clicking the sigil (or typing `roj`) opens the layer.
- Layer contents, five categories: **Volunteering** (Roj's volunteering journey), **Music**, **Games**, **Sports**, **Stories** (movies and genres, medieval favourites). Placeholder copy until Roj supplies details.

## 3. Constraints

- Same as the flythrough spec: camera and text never follow the cursor; nothing spins or shakes; reduced motion = no breaking-apart travel, forms swap instantly; lite tier = fewer pieces, no blur; no new dependencies; 3D out of the initial chunk; AA contrast both themes; flat page still carries all content (the Honours entries and the layer's content must exist in the flat fallback too, the layer as a plain section or dialog).
- The sigil stays under about 400 triangles at rest; forms reuse its parts, so they add no new geometry budget beyond the existing parts.
- Easter egg is keyboard and screen-reader reachable (a real button with an accessible name and a dialog with focus trap and Escape), not pointer-only.
- The route gains one stop (Honours): `STOPS`, the rail, nav, HUD, hash routing and keys 1-N must all stay consistent; the Contact stop stays last.

## 4. Non-goals

- No audio. No embedded players: Music is text and outbound links only.
- No per-form new meshes. Forms are arrangements of existing pieces.
- Real content for Honours and the layer (Roj supplies later).

## 5. Approaches considered

1. **Abstract recombination only:** safest and most unified, but Roj asked for forms that relate to each panel.
2. **Literal medieval objects per panel:** most story, but the mark stops reading as one mark.
3. **Panel-themed objects built from the mark's own pieces (chosen):** each form is meaningful, and the pieces keep it one mark.

## 6. Left to the builder

- Exact piece-to-form layouts (target transform per piece per form), easing, stagger, and how the break-apart is timed against the existing stop wipe.
- Where Honours sits in the route (my call: between Experience and Contact).
- Layer design (my call: a full-screen overlay in the ink-and-copper style, five cards, reveal-in using the existing system).
- Idle-hint timing (my call: pulse always on at Contact, whisper after 4 s, once per visit).
