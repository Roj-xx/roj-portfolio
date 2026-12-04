# Roj Portfolio: Sigil + scroll-reveal rework of the flythrough

Date: 2026-12-04 · Owner: Genroj Louise Laguna ("Roj") · Status: written from Roj's direction ("you decide, surprise me"); every call below is mine and can be overruled.
Supersedes the guild-hall direction (`2026-12-04-guild-hall-design.md`, dropped by Roj the same day). Builds on `2026-11-28-flythrough-design.md`: the route, scroll driver, panels, relics, flat-page fallback, quality tiers and a11y rules all stay.

## 1. Why

Roj found the world too common: purple crystals, a debris belt and a gamepad made of shards say nothing about them. Asks, in Roj's words:
- Every 3D object in every scene should fit the page and be unique to Roj, "like my own sigil".
- No gaming reference.
- Scroll and reveal motion in the spirit of ordix.org (scroll-scrubbed reveals, pinned headlines, cards that swing in, hand-drawn lines, shape wipes between sections), "something fun but also integrated with our flythrough", not a copy.

## 2. The idea (my call): one stroke

The whole journey is one signature. A single continuous line is drawn through space as you fly, and every object in the world is a piece of the same mark.

- **The sigil** (Roj's decision, 2026-12-04): a bold cross that splits four quadrants holding the letters **R · O** (top) and **J · X** (bottom): Roj plus the X of the Roj-xx handle. Layout idea inspired by a band's cross-and-letters mark that Roj showed; the arm ends and the lettering are our own, a faceted low-poly flare, never the band's shapes or font. Faceted and extruded so shards can build it. It lives in one data file (cross outline plus four letter outlines as 2D points). Swapping the mark is a one-file change. Follow-up, not in the first plan: each chapter lights one quadrant (R Origin, O Projects, J Experience, X Contact); all four lit = whole.
- **Hero:** the shards fly in and forge the sigil (replacing the gamepad). Clicking it still flies to the first chapter.
- **The Core becomes the Sigil.** It keeps its per-chapter forms, now as stages of the mark: outline only, extruded, faceted, lit edges, whole.
- **Debris, nav markers and relics** are facets cut from the sigil (same triangles, same edge-light). Gates are thin rings that carry a drawn stroke of it. The wireframe spheres and the star field go.
- **The ink line.** A copper line is drawn along the camera route as scroll progress advances, thicker as you go (the analogue of the ordix ribbon). At Contact it closes into the full signature and holds.

## 3. Reveal system (shared by the world and the panels)

Everything reads the same scroll-driven path parameter, never a timer, so it scrubs both ways and stays in step with the camera.

1. **Ink route** (above), world side.
2. **Panel text:** headings rise line by line; each panel's heading stays pinned while its cards come in.
3. **Cards:** start tilted about 12° and 40 px low, straighten and settle over their own window of progress.
4. **Drawn underlines:** a hand-drawn stroke under one key word per panel, drawn by `stroke-dashoffset` from panel progress.
5. **Stop wipe:** a copper shape sweeps across when the stop changes (scroll, rail, keys, nav). About 700 ms, never covers the panel text mid-read.
6. **Loader:** a percentage counter while the 3D chunk loads, then the sigil assembles as the warp-in starts.
7. **Surprise:** at Contact, the ink line finishes the signature and a small "Roj" sign-off writes itself under the links.

## 4. Look

- Drop the purple. Warm ink and paper with one copper accent. Dark world: charcoal ink, copper line and edge-light, warm off-white text. Light world: paper cream, ink-brown objects, copper line.
- The existing theme toggle stays; the two palettes are the two worlds. No per-stop palette flip (cut for cost; the wipe carries the "section change" feeling instead).
- Take the idea from ordix.org, never its assets, palette, illustrations or copy.

## 5. Constraints

- The camera and text never follow the cursor. No abrupt speed changes, nothing spins or shakes. Flicker/flash within the existing luminance limits.
- Reduced motion: no wipe, no tilt, no travel; the ink line and underlines appear fully drawn, reveals become instant.
- Lite tier: the ink line is a plain line (no tube), fewer debris facets, no wipe blur.
- No new dependencies (three, R3F and CSS/SVG only). 3D stays out of the initial chunk and mounts after window `load`, as today.
- Flat page fallback still carries all the content; the sigil appears there as an inline SVG in the header.
- Content stays placeholder where it is today; the production build stays gated on TBD.

## 6. Non-goals and anti-goals

- No gaming imagery or controller parts, no purple/neon/crystal-galaxy look, no stock sci-fi.
- Not a copy of ordix.org. No free-roam, audio, character model or per-project 3D props.
- Anti-goal: motion that hides the content. If a reveal delays reading, cut the reveal.

## 7. Approaches considered

1. **Panels only:** cheap and safe, but the world stays disconnected from the text.
2. **World only:** atmospheric, but the text stays plain.
3. **Both on one shared reveal system (chosen):** the only version that feels integrated.
Concept alternatives considered for the world: the Core's shattered story (still generic space), controller parts (a gaming reference, dropped), a personal sigil (chosen).

## 8. Left to the builder

- Exact point list for the monogram, facet count (aim under ~400 triangles), and the line's width curve.
- How the Core's five forms map to the five sigil stages.
- Wipe shape and easing; underline path per panel.
- Verify in the browser at the end; Roj may want to see two or three monogram options, so keep the point list swappable.
