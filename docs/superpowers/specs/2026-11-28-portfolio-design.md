# Roj Portfolio: Design

Date: 2026-11-28 · Owner: Genroj Louise Laguna ("Roj") · Status: draft, awaiting approval

## 1. Intent

A personal developer portfolio for internship applications. Roj is the engineer on their teams who makes things work. They lead projects, build across web, games, backend and tools, and "get the job done." They play Dota 2 and Roblox with friends and enjoys Souls-like and story RPGs.

The site should leave a recruiter with one word: **reliable**. It should also show that they're a gamer, without looking unprofessional.

Target roles are open, leaning toward **software development and project management**. The design must work for a frontend, SWE or game-studio reader alike.

## 2. Goals, non-goals, anti-goals

**Goals**
- Unique, interactive and simple to understand. Modern, elegant motion built with open-source libraries.
- The story unfolds as the visitor scrolls, with one code-built 3D object that changes from chapter to chapter.
- Projects show *facts*: role, team size, stack, timeline, what Roj owned, outcome.
- Dark and light themes, with a toggle.
- Honest about building with AI: "I build with AI and can explain every line that ships."

**Non-goals**
- No CMS, blog or backend. All content lives in one local data file.
- No game-engine-level 3D world, characters or detailed models.
- No multiple languages, analytics dashboard or contact-form backend (v1 uses a mailto link and social links).

**Anti-goals (failure even if it "works")**
- A recruiter can't reach projects or the resume within one or two clicks.
- The first screen is blank or loading while the 3D boots. The name and headline must render first.
- It looks like a copy of a specific game's UI (Dota, Elden Ring and so on). We take the *feel* (timing, mood, tooltip logic), never the look, terms or assets.
- It looks like generic AI-made templates: gradient-blob heroes, glowing neon on dark, a bento grid of identical cards.
- Motion that gets in the way of reading, or janks on a mid-range laptop.

## 3. Constraints

- Must load fast on a recruiter's laptop and stay usable on a phone, since recruiters often open portfolio links from LinkedIn on mobile.
- Must respect `prefers-reduced-motion` and keep text WCAG AA contrast in both themes.
- Roj describes themself as "not the creative side." Nothing in the design may depend on them producing art or 3D assets.
- Free hosting (Vercel). No paid services.

## 4. Approaches considered (for the 3D)

| Option | Trade-off | Decision |
|---|---|---|
| **1. Code-built 3D: React Three Fiber + drei** | Full control over changes between chapters, the theme switch and fallbacks. No assets or licenses. The object stays abstract. | **Picked by Roj** |
| 2. Spline scene | Polished visual editor, but Roj would have to author the 3D themself. Heavier, and harder to tie to theme and fallbacks. | Rejected |
| 3. Downloaded GLB models | Detailed models, but each needs a license check and download approval. Morphing between models is hard, and the files are heavy. | Rejected |

Visual direction: three sketches were shown (A clean professional, B loadout and tooltips, C chapter scroll). **Roj picked a C + B mix, leaning toward C.** Of three object concepts (The Core, The Build, The Lantern), **Roj picked The Core.**

## 5. The design (decided)

### 5.1 Structure: four chapters, one page
A single page that scrolls through four chapters. A chapter nav stays visible the whole time (top or side), showing the current chapter, and is clickable. Number keys **1–4** jump between chapters, a nod to the loadout direction.

| # | Chapter | Content | The Core's state |
|---|---|---|---|
| I | **Origin** | "Roj", with "Genroj Louise Laguna" beneath, a one-line headline, a short about, a "how I build" note (AI-assisted, fundamentals-first), and the skills/stack | Rough, few facets, dim |
| II | **Projects** | 4–6 projects, each "inspectable" (see 5.3) | Refined, facets catch the light |
| III | **Experience** | Team roles, leadership, orgs and events, as a timeline | Splits into orbiting shards (the team) |
| IV | **Contact** | Resume PDF download, email, GitHub, LinkedIn | Whole again and polished: the "reliable" beat |

Persistent quick access: **Projects** and **Resume** are reachable from the nav from anywhere.

### 5.2 The Core (3D object)
- A single faceted crystal built in code (for example a detailed icosahedron with a custom or physical material), rendered with React Three Fiber.
- Its shape and material change based on scroll position (facet count or sharpness, roughness/transmission, light intensity). In Experience it breaks into shards that orbit a small center, then comes back together for Contact.
- It rotates gently and reacts slightly to the pointer (parallax tilt).
- **Easter egg:** clicking it repeatedly shatters it, and then it calmly reassembles.

### 5.3 Inspectable projects (the B layer)
Each project is a calm entry in the Projects chapter (title, one-liner, thumbnail). On hover, focus or tap it opens an **inspect panel**, which works like a stat tooltip:
- Role · Team size · Stack · Timeline · What I owned · Outcome or status (e.g. "v1.0 shipped") · Links (repo, live demo)
- Monospace numerals, crisp borders. It must work with the keyboard and on touch (tap opens it, and it has a clear close action).

### 5.4 Look and feel
- **Mood:** atmospheric and calm (dusk violet-to-charcoal in dark mode), a serif display font for headings, a clean sans for body text, and monospace for stats.
- **Light mode = "daylight":** the same scene and layout, with only the lighting and palette swapped. The Core becomes clear glass in sunlight.
- **Motion intensity: balanced.** A strong hero entrance, transitions between chapters, and the inspect panel are the main moments. Everything else stays quiet.
- No colored glow halos as the main effect; depth comes from light and shadow.

### 5.5 Easter eggs (small, optional to find)
- The Core shatters and reassembles (see 5.2).
- 1–4 key navigation (also a real feature).
- Room for one or two more. Ideas for the builder: a Konami-style key sequence, or a console message for developers who open DevTools. Keep them subtle and never in the way.

### 5.6 Scroll architecture *(Claude's call, from the builder check)*
- The page scrolls normally with Lenis smoothing. **No pinning, no snap, no scroll-jacking** on any device.
- The WebGL canvas is `position: fixed` behind the content. Overall scroll progress plus the current chapter drive The Core's state (shader uniforms and transforms) through Motion scroll values.
- Chapters can have different lengths (Projects is the longest). The current chapter for the nav and for the 1–4 keys is detected with IntersectionObserver on each chapter section.

### 5.7 Performance and fallbacks *(Claude's call, revised after the builder check)*
- Name, headline and nav are plain HTML and render first. three.js, R3F and drei are **code-split and lazy-loaded**, and while they load the canvas area shows a CSS/SVG silhouette of The Core that fades into the live scene.
- Budget: LCP under 2.5 s on a mid-range phone (Lighthouse mobile), with three.js kept out of the initial JS chunk.
- **Phones get a lighter live scene** (lower pixel ratio, fewer shards, no pointer tilt), not a static image. This is the main recruiter path, so it shouldn't lose the 3D.
- **Reduced motion:** the canvas still renders, but The Core holds a static pose per chapter, with an instant crossfade instead of animated changes. Lenis and the hero entrance are off.
- **No WebGL:** the CSS/SVG silhouette stays. No pre-rendered image pipeline is needed.

### 5.8 Inspect panel behaviour *(Claude's call)*
- Desktop: a popover anchored to the project entry. It opens on hover or focus, stays open on click, and closes with Esc or a click outside. It doesn't trap focus.
- Touch and narrow screens: a bottom sheet with a close button, which traps focus while open and locks background scroll.

### 5.9 Quality bar *(Claude's call)*
- Automated pass before shipping: Lighthouse (performance and accessibility), axe, and the taste-skill browser gate. Contrast checked in both themes.
- A quick manual check on a real phone, done by Roj.

## 6. How it gets made (stack)
Chosen by Claude after Roj handed over the "how." Roj picked option 1 for the 3D.
- **React + Vite + TypeScript**, deployed on **Vercel**
- **Tailwind CSS**, needed by React Bits and Motion Primitives
- **Motion** (framer-motion successor) for UI animation and scroll-linked values
- **React Three Fiber + drei** for The Core
- **Lenis** for smooth scrolling (off when reduced motion is on)
- **React Bits / Motion Primitives** components copied in where they fit (text reveals, etc.)
- Content in a single typed data file (`src/content.ts`)

## 7. Inputs Roj must provide (manual)
- For each of 4–6 projects: name, one-liner, role, team size, stack, timeline, what they owned, outcome, repo/demo links, and 1–3 screenshots if available.
- Experience entries: role, org or event, dates, one line on what they did.
- Resume PDF, email, GitHub and LinkedIn URLs.
- A short about or headline in their own words (Claude can draft one for them to edit).

Until these arrive, the build uses clearly marked placeholder content (e.g. "Project name TBD"). It is **not deployed publicly** until real content replaces every placeholder. Hosting: a free `*.vercel.app` URL; a custom domain is optional and can come later (it costs money, so it's Roj's call).

## 8. Timeline
**Live by 2026-12-12** (Roj: "within 2 weeks"). To protect that date, build in two passes:
- **v1 (must ship):** all four chapters, The Core with its per-chapter states, inspect panels, theme toggle, 1–4 keys, all fallbacks, the quality bar, real content.
- **v1.1 (only if time allows):** the shatter easter egg and any extra easter eggs, plus extra motion polish.

Roj's content (section 7) is needed by about **2026-12-08** so there's time to put it in and check it.

## 9. Left to the builder
- Exact colors, type pairing, spacing scale and motion timings, within the mood above.
- Exact geometry and shader approach for The Core and its per-chapter states.
- Nav placement (top vs. side) and the inspect panel layout.
- Which React Bits or Motion Primitives components to use.
