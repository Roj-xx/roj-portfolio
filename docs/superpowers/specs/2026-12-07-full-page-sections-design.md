# Roj Portfolio: full-page sections that pause the flight

Date: 2026-12-07 · Owner: Genroj Louise Laguna ("Roj") · Status: Roj made the decisions in section 2 in conversation on 2026-12-07. Anything marked *my call* is mine and Roj can overrule it.
Builds on `2026-12-04-sigil-forms-design.md` and `2026-12-04-sigil-flythrough-design.md`. The fly-through, the Core and its forms, the ink line, relics, HUD, rail, nav labels, keys 0–5, hash routing, the inspect sheet and the flat fallback all stay.
The visual reference is in the mockups `.superpowers/brainstorm/426-1796634612/content/contact-v4.html` (sections) and `beyond-v1.html` (option A). They are gitignored, so the look is restated here.

## 1. Why

Each panel currently has a lot of text packed into a small floating box. Roj wants each section to use the whole page, styled like the teammate's site (https://johnryan-portfolio.vercel.app/). That means a different presentation per section (a carousel, a year-by-year scroll, flip cards) with simple motion and plain, simple words. Roj said: "no other bullshit or fancy words".

## 2. Decisions (Roj's)

- **Keep the 3D fly-through.** The camera still flies between stops.
- **Scroll pauses at each stop** (option 1 of 2). When the camera parks, it holds still, and the section covers the screen in front of the 3D. While parked, scrolling drives the section itself. At the end of the section, the next scroll flies on. Scrolling up reverses everything exactly. Option 2 was a section with its own inner scroll box, rejected because it gives two kinds of scrolling.
- **Origin:** very little text.
  - One headline with a rotating last word: "I build web apps. / games. / tools. / backends."
  - One short line: "Lead programmer. I get projects shipped."
  - One horizontal row of only the main tech: React, TypeScript, Node.js, Flutter, Firebase, Unity. Each tile has an icon and lifts on hover.
- **Projects:** a carousel showing one project per slide.
  - The screenshot is on the left. On the right:
    - kicker "01 / 05 · status"
    - name
    - one-liner
    - "role · team of N · timeline"
    - stack chips
    - a primary button
  - The button is "Visit site ↗" when there is a demo link, otherwise "Details", which opens the existing inspect sheet.
  - Motion:
    - slides move sideways
    - the text rises in line by line
    - the screenshot zooms slightly on hover
    - progress bars at the bottom left, one per project
  - Scrolling moves to the next slide. In the flight, slides never change by themselves.
- **Experience:** a year-by-year scroll.
  - Left column, which stays put:
    - kicker
    - Work (4) / Leadership (6) tabs
    - a big outlined year that rolls up when it changes
    - the current role and org
  - Right column: the role cards on a vertical line. The current one is lit and the others are dimmed, and a card slides right on hover.
- **Honours:**
  - A row of four numbers that count up when the section arrives: Championships, Top 12 PH Startup Week, Awards, Trainings & certs.
  - Flip cards, which turn on hover or focus to show what the award was for:
    - four big ones for the championships
    - four small ones: Top 12, Base Hackathon, PH Startup Week exhibitor, Dean's Lister
  - A second screen with the remaining honours and the certificates list.
- **Contact:**
  - headline "Let's build something that ships." and the blurb
  - the email in a box that fits its length, with proper padding
  - an icon-only copy button that turns green when copied
  - five round icons in the accent colour, in this order:
    - phone (click copies +639955436453, with a tooltip showing "+63 995 543 6453 · click to copy")
    - LinkedIn
    - Facebook https://www.facebook.com/roojjj.xx
    - GitHub https://github.com/Roj-xx
    - Discord https://discord.com/users/889526388477005924
  - Tooltips sit below the icons.
  - The Signature (sigil draw) stays.
- **Contact Core form is an envelope** sealed with the sigil. This is already built (813fadb).
- **Beyond the office**, option A: five panels side by side, each with an icon (heart, note, gamepad, ball, film).
  - The one you point at, tap or focus slides open wide to show its list, and the others shrink to a strip with the name written sideways.
  - Volunteering starts open. The kicker says "Off the clock".
  - Music shows a "My Spotify ↗" button in place of the bare URL.
  - It stays a dialog opened from the envelope, as now.
- **Deferred by Roj:** drawn lines per section (heading underlines, a drawn Experience timeline). Leave `Underline` as it is and add no new drawn-line effects.

## 3. Constraints

- No new dependencies.
- three.js stays out of the entry chunk. The section layer is plain DOM and CSS. The scroll mapping must stay importable without three.js (as `scrollDriver.ts` is today).
- AA contrast in both themes (night and daylight). Every colour in the mockups maps onto the existing theme variables: the mockup's `--accent`, `--card` and `--line` become whatever flight.css already uses, so daylight works.
- **Reduced motion:**
  - holds and scroll-stepping still work
  - slides, the year roll, line-by-line rise and count-up switch instantly or show their final state
  - flip cards show the back text under the front instead of rotating
- **Accessibility:**
  - every interactive thing is a real button or link with a name
  - flip cards are focusable and flip on focus
  - the carousel bars and tabs work from the keyboard
  - sections other than the current stop's stay `inert`, as panels are today
  - focusing an element that belongs to a later step (Tab into slide 4) scrolls the page to that step
- **Lite tier and portrait** keep working (see 5.6).
- Copy stays plain. Content lives in `src/content.ts`, and the content check (`scripts/check-content.ts`) must still pass.

## 4. Non-goals

- No change to the route positions, the forms (other than placement of the Core on screen), relics or the ink line.
- No autoplay in the flight. The mockup's timer was only for the demo.
- No embedded Spotify or other players.
- The flat fallback page is not redesigned beyond Contact and Beyond (see 5.7).

## 5. Design

### 5.1 Scroll map: flights and holds

The page scroll is cut into segments in order:

`hero` · `fly 0→1` · `hold 1` · `fly 1→2` · `hold 2` · … · `fly 4→5` · `hold 5`

- A fly segment is the current flight. The camera path parameter `c` eases from `i` to `i+1`, using the same `smoother` easing as `targetC`.
- In a hold segment, `c` stays exactly at the stop and a hold progress `h` (0..1) runs.
- Lengths are in viewport heights. *My call, tune by feel:*
  - fly = 1.6
  - hold length = steps × 0.9 + 0.5. The 0.5 is a settle at the start, so a fling doesn't skip step one.
- Steps per stop:

  | Stop | Steps |
  |---|---|
  | Origin | 1 |
  | Projects | number of projects (5) |
  | Experience | roles in the longer tab (6) |
  | Honours | 2 screens |
  | Contact | 1 |

- One pure module, `src/flight/scrollMap.ts` (no three.js), exports:
  - `segments(steps[])`
  - `mapScroll(y01) → { c, stop, h, step }`
  - `holdStart(stop) → y01`
  - `totalScreens()`
- The spacer height becomes `totalScreens()` × 100vh, replacing the fixed 1100vh.
- `syncStop` uses the stop from `mapScroll` (the stop counts as "current" from the middle of the fly into it).
- `goToStop(k)` scrolls to `holdStart(k)`.
- The camera reads `c` from this map in place of `targetC`. `targetC` and `stopForProgress` are removed, or reimplemented on top of the map.
- The resize logic keeps working, because it preserves progress.
- Each frame, the scroll driver writes `h` and `step` to the store:
  - the hold progress goes to a mutable shared value, not React state per frame
  - `step` goes to React state only when it changes
- **Experience tabs:** Work and Leadership share the same 6 steps. On the Work tab (4 roles), steps 5 and 6 stay on the last role. Switching tabs keeps the scroll position and maps the step to the role with the same index, clamped. *My call.*
- **XP bar form:** fills with Experience `h` (0..1) in place of the current `xpFill(c)` past the stop. `xpFill` becomes a function of `h`.

### 5.2 The section layer

- The five panels stop being world-space boxes. `PanelDriver`'s projection and fitting are removed.
- Each section is a full-viewport `position: fixed` layer inside `#panels`. It keeps its `id`, kicker, `inert` and `aria-hidden` rules, and keeps `panelEls`, so focus-on-arrival still works.
- **Visibility:** a section fades in over the last ~25% of the fly into its stop and fades out over the first ~25% of the fly out. It is fully shown for the whole hold.
  - `pointer-events` is on only when it is at least half shown.
  - The existing `--rv` reveal variable is driven by this fade (the `.rv` stagger stays).
- The 3D stays visible behind the section. The section has no opaque background; at most a soft vignette on the text side to keep AA contrast over the world.
- **The Core stays visible at every stop,** moved to the empty area of each layout. `STOPS[i].core` gets new values, tuned in the browser. *My call:*

  | Stop | Where the Core sits |
  |---|---|
  | Origin | right half, centred vertically |
  | Projects | small, top right, above the text column |
  | Experience | left column, under the year and current role |
  | Honours | top right, beside the kicker |
  | Contact | right half |

  The Core spot is a screen-space target, so it does not depend on `panel` offsets. `STOPS[i].panel` is no longer used to place DOM.
- The content max width is about 1240 px with 7% side padding, as in the mockup.

### 5.3 Per-section behaviour driven by the hold

Origin, Contact:
- One step. The hold is just the settle, so the section is fully readable on arrival.
- Origin's rotating word runs on a 2 s timer while the section is shown, and pauses otherwise. Reduced motion shows "web apps." only.

Projects:
- `step` picks the slide. Bars before the current one are full, the current one fills with the fractional `h` within its step, and the rest are empty.
- Clicking a bar or the arrows scrolls the page to that step's position.
- The text rise and slide move are CSS transitions keyed to the slide change.

Experience:
- `step` picks the lit role. The left year and current-role text update with a roll-up.
- The right column moves so the lit card sits at about 35% of the screen height (a translate driven by the step), with no inner scrollbar.

Honours:
- Step 1 is the stats and the eight flip cards.
- Step 2 slides the first screen up and shows the rest: the other honours and the certifications list. The certifications are the collapsed entry's items, laid out in two columns.
- Count-up runs once each time the section arrives (about 0.9 s, ease-out). Under reduced motion it shows the final numbers.

Contact:
- Copy email: writes `content.contact.email` to the clipboard. The icon turns into a check on green for 1.5 s, and an `aria-live` polite message says "Email copied".
- Phone: the same, with "Phone number copied".
- If the clipboard API is missing or rejects, select the text and show "Press Ctrl+C to copy".
- The Resume button stays conditional on `content.contact.resume`, as now.

### 5.4 Content changes (`src/content.ts`)

New fields, *my call* on names:
- `origin: { words: string[]; line: string; tech: string[] }`
  - words = `['web apps.', 'games.', 'tools.', 'backends.']`
  - line = `'Lead programmer. I get projects shipped.'`
  - tech = the six names above
  - The check script verifies each tech name is in the Tech skills group.
- `contact.phone = '+639955436453'`, `contact.facebook`, `contact.discord`.
- Projects need a `status` label for the kicker. Use the mockup's wording:

  | Project | Status |
  |---|---|
  | VELLA | Beta, live |
  | Myth Mayhem | Competition entry |
  | KALINGA | Hackathon entry |
  | AGAP | In development |
  | JOPROL | Commissioned, live |

  There is no such field yet, so add `status`.
- **Project one-liners:** the slide uses the mockup's shorter lines, kept in a new `short` field. The longer `oneLiner` stays for the inspect sheet and the flat page.

  | Project | Short line |
  |---|---|
  | VELLA | A blood donation platform that connects donors with hospitals and communities. |
  | Myth Mayhem | A 1v1 card battler built on Philippine mythology. |
  | KALINGA | Private, judgment-free help finding STI testing near you. |
  | AGAP | Disaster alerts that still work when the internet is down. |
  | JOPROL | A website for a local silog restaurant, built and deployed solo. |
- **Honours:**
  - Mark the eight card entries with `card: 'big' | 'small'` and a short `label` for the card's top line (Champion · 2026, Finalist, 2nd Runner-up, Exhibitor · 2026, Academic).
  - The flip's back side is the existing `issuer` plus `note`.
  - The four counts are computed from content, not hard-coded:
    - championships = honours whose title starts with "Champion"
    - Top 12 = the fixed label from that entry
    - awards = number of honour entries excluding the certifications entry
    - certs = number of items in the certifications entry
- **Removed from the flight UI:** the full skills chip list and the "used in" skill filter on Origin (`skill` in the store, `projectsUsing` dimming on Projects). The Tech group stays in content for the check script. *My call*, because Roj asked for Origin to be "really simple, not so much text". Delete the store field and the dimming code; keep `projectsUsing` only if something else uses it.

### 5.4b Inspect sheet and the Core at Experience

- **Inspect sheet:** each slide shows "Visit site ↗" as the primary button when there is a demo link, plus a plain "Details" button that opens the existing inspect sheet. AGAP has no screenshot, so it shows a "no site yet" placeholder and only "Details". *My call*, so the sheet's details (what Roj built, the outcome, repo links) stay reachable for every project.
- **The camera no longer docks** when the sheet opens. It stays parked at Projects and the sheet opens over it. Delete the card-offset camera move (`dock.ts` target, the `Rig.tsx` dock branch, `scales`/`fits`) and keep the sheet itself. *My call.*
- **Experience Core split is dropped.** The click toggle that splits the Core into one shard per role, `split` and `role` in the store, and the shard code in `Core.tsx` go. The XP bar form, filling with `h`, is what Experience shows. The shards would cover the year column, and the lit role card already does that job. *My call.*

### 5.5 Beyond the office

`BeyondLayer` keeps its dialog behaviour (focus trap, Escape, close button, outside click, scroll lock, return focus). Only the inside changes, to option A:
- header with the kicker "Off the clock" and the title "Beyond the office"
- five panels in a row
- `.on` panel: `flex-grow` about 3.4 and `min-width` 280 px, showing the item list
- the others: icon plus the name written sideways
- Each panel is a button-like region with `aria-expanded`. Hover, click and focus open it.
- Items starting with `https://` render as a pill link. For Spotify it is labelled "My Spotify ↗"; otherwise the hostname. Keep the existing rule.
- Portrait/phone: panels stack vertically, the open one expands downward, and names are not rotated. *My call.*
- Reduced motion: no width animation.

### 5.6 Portrait and lite

Portrait (aspect < 0.8) keeps the Core strip at the top (`PORTRAIT_BAND_TOP`) and puts the section below it:
- Origin: tech tiles wrap 3 × 2.
- Projects: screenshot on top, text below.
- Experience: single column with the year above the lit card.
- Honours: stats 2 × 2 and flip cards in one column, flipping on tap.
- Contact: icons wrap.

Holds and steps are the same. If a step's content is taller than the band, it may scroll inside the band, as the portrait panels do today (Lenis `allowNestedScroll`).

Lite tier: same layout. Only the 3D behind it is lighter.

### 5.7 Flat fallback page

The flat page (no WebGL) keeps its current chapter components and normal scrolling. *My call*, as a rare fallback. Two parts are updated so the information matches:
- `chapters/Contact.tsx`: the email box with copy, and the five icons. Shared with the flight as one component.
- Beyond: it is the same `BeyondLayer`.
- Origin on the flat page may keep the full skills list.

### 5.8 Tests

Unit:
- `scrollMap`:
  - segment order and lengths
  - `c` is exactly the stop integer throughout a hold
  - continuous and monotonic over the whole range
  - `holdStart` round-trips
  - steps count per stop matches content
- The XP fill as a function of `h`.
- Honours counts computed from content.
- Copy buttons, with the clipboard mocked: success and fallback.
- Beyond panels open on focus and `aria-expanded` is right.
- Existing tests for the removed skill filter are deleted.

e2e:
- `flight.spec` and `flight-readability.spec` are rewritten for full-page sections: the section fills the viewport, text is not scaled, and the Core is not overlapping the text box at each stop at 1280×800 and in portrait.
- `flight-interactions`: Projects bars and arrows move the scroll to the right step; Tab into a later slide scrolls there.
- `nav`: keys 1–5 land at hold starts.
- `beyond`: still opens, traps focus and closes.
- Contrast: run on each section in both themes.

## 6. Approaches considered

1. **Scroll pauses at stops (chosen).** A scroll map with hold segments drives both the camera and the section content. It is one continuous scroll that reverses exactly, and it is closest to the teammate's site. It is the most work, because the scroll-to-camera mapping and the panel projection are both replaced.
2. **Scroll inside the section.** A full-screen layer with its own scroll box, which hands back to the page at its end. Less camera work, but there are two kinds of scrolling (clunky on trackpads and phones), and carousels and the year roll would need timers or clicks. Rejected by Roj.
3. **Bigger world-space panels.** Keep projecting the boxes, just larger. Dropped: scaled DOM text is never crisp except at park, and a box can't hold a carousel or a sticky column well.

## 7. Left to the builder

- Exact fly and hold lengths, fade windows, easing curves and durations, within the feel described.
- Final Core spots per stop, tuned in the browser against the layouts.
- Icon drawings (the mockup SVGs are fine to reuse).
- How the per-frame `h` reaches the components (CSS variable, a shared mutable, or a subscription), as long as React doesn't re-render every frame.
- Splitting the work into commits, and the order the sections are built in. Suggested order: scroll map first, then each section, then Beyond, Contact on the flat page, and the tests.
