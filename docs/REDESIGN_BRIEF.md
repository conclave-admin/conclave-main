# Conclave redesign — decision brief

> Read this before changing any UI. This redesign is **decide first, then build**. Work through the decisions in section 4 with the owner, record each answer in this file, and only then start the phases in section 7. Don't start building a component whose decisions are still open.

## 0. Scope lock (read first)

**Only change what the owner has explicitly said to change.** The approved list, as of 3 Dec 2026:

1. The spinner / loader (starting point).
2. The Toast.
3. Most of the icons.
4. Homepage animation, inspired by runintent.xyz.
5. Animation of the left panel on `/register` (and sign-in, which shares it). Later, not first.
6. General retouching so the UI looks more sophisticated and professional, within the rules in sections 1 and 8.

Everything else is **not approved**, including (but not limited to) colours, the brand mark, layout, copy, and any component or page not listed above. Items in section 4 (type, shape language, shadcn use) and phase 5 (other primitives) are *proposals*: don't act on them until the owner says yes.

**What to do when you notice something that isn't on the approved list:** don't change it. Add it to the "Parked: noticed, not changed" list at the end of this file (what, where, why it matters), and **remind the owner of it** at a natural pause, such as the end of a phase. The owner decides. The same applies to things the plan or conversation implies but nobody has said (a missing state, a related screen that will look inconsistent next to the new loader, an accessibility gap). Surface it, don't fix it quietly.

Parked items so far (from Claude's review, none acted on):

- Other places that show a loading state and may not use the shared Spinner (check when the loader ships).
- Toast: the new error glyph (D7) and whether tones other than error need new glyphs.
- Icons: any icon not redrawn will sit next to redrawn ones; decide the cut-off ("most" is not "all").
- Input borders are visually faint (contrast ~1.2:1) but colours are fixed; decide whether to address through non-colour means.
- Stale colour comments in `index.css` (comment text only).
- Landing rule "no continuous animation loops" conflicts with looping demos (D6).
- Homepage looping counters must reset cleanly (Intent's overflowed).
- Mobile and `prefers-reduced-motion` behaviour for every new animation.
- Design system artifact will be out of date after each shipped change (phase 7).

## 0b. Spinner: DECIDED direction "Relay" (owner, 3 Dec 2026)

Visual reference (owner's private design canvas, may not be openable; the values below are the source of truth): https://claude.ai/artifact/ASzCr1KQLnQnqCS1PVevbB

**Concept.** The three arcs of the mark chase each other clockwise around the ring, the front one leaving first. Each arc stretches forward as it leaves, its tail catches up a beat later, then it squashes gently as it lands back in the mark. The logo reassembles on every lap.

**Geometry** (viewBox `0 0 192 192`): three `<circle>`s, `cx=108 cy=96 r=72`, `pathLength=360`, `stroke-width=32`, `stroke-linecap=round`, `fill=none`. Stroke is the mark gradient (`userSpaceOnUse`, x1=172 y1=8 → x2=28 y2=184; stops `#8b80f6` 0, `#5a50e2` .5, `#3a32b1` 1).

**Resting state (= the logo; also the reduced-motion state)** as `dasharray` / `dashoffset`:
- arc 1: `60 300` / `-250`
- arc 2: `60 300` / `-150`
- arc 3: `60 300` / `-50`

These are taken from `client/src/assets/brand/logo.svg`: solving its three arc commands gives a ring centred (108, 96), r=72, carrying three equal 60deg arcs that start at 250/150/50deg. The ring is deliberately not centred in the viewBox. Verified at 99.5% pixel overlap against the logo.

**Keyframes** (arc 1; arcs 2 and 3 use the same shape with their own offsets):
- 0–22%: rest. 40%: dash 90, offset −254. 58%: dash 94, offset −370. 80%: dash 72, offset −568. 92%: dash 63, offset −602. 100%: rest dash, offset −610 (a full lap of −360).
- Arcs 2 and 3 are identical in shape, each starting from its own resting offset (−150 and −50, ending −510 and −410). Expressed as deltas from each arc's own rest — dash +0/+0/+30/+34/+12/+3/+0, offset 0/0/−4/−120/−318/−352/−360 — one table drives all three, and each travels exactly 360 over the loop.
- Easing `cubic-bezier(.7,0,.3,1)`. Stagger: arc 2 starts 0.18 s after arc 1, arc 3 0.36 s after (scale with duration).
- **Duration: 3 s per loop (owner set speed 1.5 on a 2 s base).** Make it one constant so it can be tuned.
- Must loop seamlessly, with no visible jump at the loop point.

**Liquid merge.** The original uses an SVG goo filter (`feGaussianBlur stdDeviation=9` → `feColorMatrix` alpha `22 -9` → composite over source). Test it at 16 and 20 px. If it renders inconsistently or costs frames, fall back to plain arcs with the same stretch motion (parked item below).

**Sizes and use:** 16 inline, 20 in buttons, 32 panel, 48 page, 40 with a label ("Loading your rooms") in a centred page-load state. On the primary (filled brand) button use a single-colour version (`currentColor`).

**Accessibility (to implement in code):** wrap in an element with `role="status"` and a text label ("Loading", or the specific label), visible or visually hidden; hide the SVG itself from screen readers (`aria-hidden`). Respect `prefers-reduced-motion`: show the static mark (resting state), no animation, keep the label.

**Build with Anime.js**, inside the shared `Spinner` component (`client/src/components/ui/Spinner.jsx`), keeping its current props/sizes so existing call sites don't break. Pause when the tab is hidden; clean up on unmount.

**Parked from review (don't change colours; ask the owner):**
- Dark theme: the gradient's darkest end `#3a32b1` is ~1.9:1 against the dark card colour `#161c27`. Option: on dark surfaces draw the spinner in the plain brand colour and keep the gradient on light. Owner decides.
- Check whether any loading states in the app don't use the shared `Spinner`.
- Goo filter performance / cross-browser check at small sizes.
- ~~**The fixed resting values don't reproduce the mark.**~~ **RESOLVED 3 Dec 2026** — corrected above to the mark's true geometry (centre (108, 96), three equal 60deg arcs at 250/150/50deg). Original finding: Section 0b calls the resting state "= the logo", and the concept depends on it ("the logo reassembles on every lap"), but the two disagree. Solving the three arc commands in `client/src/assets/brand/logo.svg` gives a ring centred **(108, 96)**, r=72, with three **equal 60deg** arcs starting at 50/150/250deg. The brief fixes the ring at (96, 96) with sweeps of 57.2/71.2/57.2deg, so the resting mark sits 12 units (6%) left of the real one and its arcs are unevenly weighted — 64% pixel overlap when rendered against the logo. Owner chose the exact mark; the spinner and this section now carry those values.

## 0c. Toast: DECIDED direction "Glyph" (owner, 4 Dec 2026)

Visual reference (owner's private design canvas, may not open for Claude Code; the values below are the source of truth): https://claude.ai/artifact/ASzCr1KQLnQnqCS1PVevbB (boards "Toast · Directions / Tones / Variants / Stack / Mobile / Context"). Rejected: B "Tile" (tinted glyph square) and C "Bar" (dark inverted snackbar).

**Concept.** A quiet surface card with a hairline border. The tone lives only in a shaped glyph: colour appears in the glyph and nowhere else; title in ink, detail in muted. **No coloured left stripe** (remove the current `border-l-4`), no tinted backgrounds.

**Card.** `max-width` 380px (360 in stacks), `padding: 12px 8px 12px 14px`, `gap: 12px`, 1px `line` border, `border-radius: 12px`, `surface` background, `flex`, items aligned to the top. Glyph and dismiss stay pinned to the first line so a stack lines up; the layout only grows downward.
- Shadow (new, proposal for owner sign-off, since the brief previously allowed only `shadow-modal`): light `0 1px 2px rgba(27,32,45,.05), 0 8px 24px -12px rgba(27,32,45,.16)`; dark `0 1px 2px rgba(0,0,0,.3), 0 12px 28px -12px rgba(0,0,0,.55)`.
- Title: 14px / 20px, weight 600, letter-spacing -0.005em, `ink`. Description: 13px / 19px, weight 400, `muted`. 2px gap between them. Font Inter Tight.

**Glyphs** (20x20, `viewBox 0 0 24 24`, `fill none`, `stroke currentColor`, `stroke-width 1.75`, round caps and joins, `aria-hidden`). Colour = the tone token (existing colours only): success `#15804a` / `#6ed39b`, warning `#a16207` / `#ebbe68`, error `#b91c1c` / `#f58f8f`, info = brand (`#4f46e5` / `#818cf8`).
- success: `<circle cx="12" cy="12" r="9"/><path d="M8.25 12.4l2.5 2.45 5-5.35"/>`
- info: `<circle cx="12" cy="12" r="9"/><path d="M12 11v5.25"/><path d="M12 7.75v.01" stroke-width="2.4"/>`
- warning: `<path d="M10.27 4.04 2.84 17a2 2 0 0 0 1.73 3h14.86a2 2 0 0 0 1.73-3L13.73 4.04a2 2 0 0 0-3.46 0Z"/><path d="M12 9.5v4"/><path d="M12 16.6v.01" stroke-width="2.4"/>`
- error (the dedicated glyph; the only octagon in the product): `<path d="M8.3 2.75h7.4l5.55 5.55v7.4l-5.55 5.55H8.3l-5.55-5.55V8.3Z"/><path d="M9.4 9.4l5.2 5.2M14.6 9.4l-5.2 5.2"/>`
Each tone has its own shape, so tone never relies on colour alone.

**Variants.** Title only; title + description; with action button(s) (e.g. "Undo", "Try again": 28px min-height, `padding 0 10px`, 1px `line` border, radius 8, weight 600 13px, hover bg `canvas`); clickable. A clickable toast: the whole card opens its target, a 16px chevron (muted, becomes ink and nudges 2px right on hover) hints at it, hover darkens the border, keyboard focus shows a 2px brand outline offset 3px on the card. **Dismiss stays its own button and must not trigger the card's click** (keep the current stop-propagation behaviour).

**Dismiss button.** 28x28 (44x44 target on touch), radius 8, 16px close icon; muted at rest; hover bg `canvas` + ink; pressed bg `line`; keyboard focus 2px brand outline, offset 2px.

**Roles.** Error: `role="alert"`; success, info, warning: `role="status"` (keep the current `aria-live` behaviour). Keep tones and the existing auto-dismiss durations in `Toast.jsx`; the design doesn't specify new ones.

**Stack and motion (use Motion for these).** Newest on top; a fourth toast pushes the oldest out. Enter 240 ms, `cubic-bezier(.2,.8,.2,1)`: the slot opens its height first (0-40%), then the card fades in from `translateY(-6px)`. Exit 240 ms, `cubic-bezier(.4,0,1,1)`: fades out and slides `translateX(12px)` (first 50%), then the slot collapses. Stack gap 8px; the stack reflows as slots open and close. **Reduced motion:** no slide, fade or height animation; toasts appear and leave in one frame and the stack reflows in one step.

**Placement.** Desktop: top right, under the room header, so it never covers the composer or the send button. Mobile (360px): drops in under the room header, 8px from each side, full width; dismiss and actions grow to 44px targets. Thumbs live at the bottom, so the top is the one place a toast won't be covered.

**Copy (sample, sentence case, no exclamation marks):** "Message scheduled / It will send to Product launch tomorrow at 09:00."; "Your catch-up digest is ready / 14 messages and 2 decisions since you left."; "You're offline / Messages you write will send when you reconnect."; "Couldn't send your message / Check your connection, then try again. Your draft is saved."

**Build.** In the shared `Toast` component (`client/src/components/ui/Toast.jsx`) and wherever toasts are mounted/stacked, keeping the public API and existing call sites working. Own PR, branch `feat/toast-glyph`, separate from the spinner.

**Parked from review (don't act; ask the owner):**
- The new shadow values above are new elevation tokens (they use ink-based rgba, no new colour hue). Needs owner OK.
- Info uses the brand colour for its glyph; keeps colour use to the glyph only.
- The design shows no auto-dismiss durations or hover-pause behaviour; confirm the existing behaviour is kept.
- The old icon set is being redrawn later; these four glyphs are drawn to the same spec (24x24, 1.75 stroke), so they can join the new set.

## 0d. Homepage demo: DECIDED direction (owner, 5 Dec 2026)

**Status:** designed in the owner's canvas and approved. Not yet built. Scope lock (section 0) applies: only build what is described here. Anything else you notice goes in the parked list at the end of this section.

**Reference files** (exported from the canvas; the canvas link may not open for you): `docs/design/landing-demo/` holds `demo.css` (the exact styles), `Demo.dc.html` (desktop), `Demo-Mobile.dc.html` (phone) and `Demo-Landing.dc.html` (the section around it). They are design-canvas files, not runnable app code: read them for exact markup, copy, geometry, timings and class styles, then rebuild them as React under the repo's rules (`docs/CLAUDE.md`: Tailwind tokens, no hardcoded hex, icons from `assets/icons`, no inline SVG). Do not copy the "Relay spinner" rules from the canvas CSS: use the shipped `Spinner` component.

### What it is
A short, self-playing product demo that replaces the static product illustration on the landing page. It tells one story in one room ("Product launch"): teammates talk, a message is marked as a decision, an action item is assigned, a catch-up digest summarises it. Beneath it a stage bar steps through Chat, Decide, Assign, Catch up. It plays while visible, pauses when scrolled away, and loops.

### Placement and copy (the section around the demo)
- Section `id="product"`: kicker "Product"; heading "Decisions that *stay decided*" (Instrument Serif, the `em` italic); lead "Conclave turns the moment a room agrees into a decision with an owner and a date, so nobody has to scroll back to find it."
- Desktop (above 1080px): the 1000x640 window demo, centred, `max-width: 100%`. At 1080px and below: the phone demo (390 wide). Same story and timings.
- Below the demo, four columns (Chat / Decide / Assign / Catch up):
  - Chat: "Rooms for every project, with replies that stay in context."
  - Decide: "Mark the message where the room agreed. It becomes a decision anyone can find later."
  - Assign: "Turn the next step into an action item with an owner and a due date."
  - Catch up: "Back after a day away? A catch-up digest shows what changed in a minute."
- **Open question (parked):** the current landing product section has keyboard-accessible tabs for conversations, decisions and tasks (`ChatMock`, `FeatureBlocks`). The design replaces that section's illustration. Confirm with the owner whether the tabs are removed or kept before deleting anything.

### The script (one clock, all times in ms)
The demo is **a pure function of one clock `t`**, not a set of independent timers: every element's visibility, typed text and position is derived from `t`. That makes it seekable (stage buttons), pausable, deterministic, and trivial to freeze for reduced motion.

- Loop length 16500 ms: story 0-15000, then at 15000 the stage container fades out over 600 ms (`.is-reset .stage-c{opacity:0}`), then a short blank beat, then `t` wraps to 0. Everything resets (typed text, counters, cards): **nothing may accumulate across loops.**
- Stage boundaries: `[0, 5200, 7600, 11000, 15000]` = Chat, Decide, Assign, Catch up.
- Chat (0-5200). A typing indicator (three dots, `td` keyframe) precedes every message.
  - 400-1300 Ada typing; 1300 message: "Are we shipping the new onboarding on Thursday?" (09:41)
  - 2000-2900 Tunde typing; 2900 message: "QA is clean. Only the invite email copy is left." (09:42)
  - 3600-4500 Ada typing; 4500 message: "Then let's ship Thursday. I'll own the announcement." (09:43)
- Decide (5200-7600).
  - 5000-10700 a fake cursor is visible; it moves to Ada's last message at 5300 (`left/top` transition .7s `cubic-bezier(.2,.8,.2,1)`).
  - 5700-6350 a small toolbar "Mark as decision" appears at the message.
  - 6100-6250 press (cursor scales .86, toolbar button background `canvas`); 6100-6550 a click ring pulses.
  - 6250 the message is pinned: border becomes brand, a "Pinned" tag pops in.
  - 6450 the right panel shows a decision card (slides in from the right): badge "Decided", date "Tue 9 Dec", title "Ship onboarding on Thursday", Ada, "Ada · from Product launch".
- Assign (7600-11000).
  - 7200 cursor moves to "Add action item"; 8000-8150 press; 8000-8450 click ring.
  - 8200 an action card appears; the title types out from 8300 over 1100 ms ("Write the launch announcement") with a blinking caret until 9650.
  - 9700 assignee chip (Ada) pops in; 10100 "Due Wed" chip drops in.
- Catch up (11000-15000).
  - 11200-12200 an info toast, "Preparing your catch-up" (with the shipped `Spinner`, inline, ~20px).
  - 12200 the toast becomes "Your catch-up digest" / "1 decision and 1 action item since you left." with two rows: "Decided: Ship onboarding on Thursday" and "Ada · Write the launch announcement · Wed".
  - 12200-15000 hold on the finished state.
- Mobile: same `t`, same copy; the cursor is a 36px "tap" circle instead of an arrow (offset 18px), the toolbar is a pill "quick action" (`.qa`) near the message; the digest appears as the toast at the top.
- **Reduced motion (and print/no-JS fallback): render the frozen state at `t = 14000`** (decision, action item with assignee and due date, digest visible, stage bar on step 4, no cursor), with no animation or transition. Respond live if the OS setting changes (`matchMedia` change listener).

### Controls and rules (non-negotiable)
- Plays only while at least 25% is on screen (`IntersectionObserver`, threshold .25), pauses when the tab is hidden (`document.hidden`), and clamps the per-frame time step to 200 ms so a throttled tab doesn't jump.
- A real **Pause/Play** button (`aria-label` "Pause demo" / "Play demo") is required: moving content that lasts over 5 seconds needs a pause control. 32px, 1px `line` border, radius 8.
- The stage bar is four real `<button>`s in a `role="group"` with `aria-label="Demo steps"`; the current one has `aria-current="step"`. Pressing one sets `t` to that stage's start + 1 and resumes. Each button shows a 3px progress bar (brand fill) that fills with the stage's progress, completed stages full.
- The visual demo is decorative: wrap it in `aria-hidden="true"`; provide one screen-reader description instead (class `.sr`): "A short looping product demo. In the Product launch room, Ada asks if the new onboarding ships Thursday, Tunde says QA is clean, and Ada confirms. Her message becomes a decision, Ship onboarding on Thursday. An action item, Write the launch announcement, is assigned to Ada, due Wednesday. A catch-up digest then summarises 1 decision and 1 action item."
- Focus: `outline: 2px solid brand; outline-offset: 3px` on the stage buttons and Pause button.
- The window is an illustration, not the real app: build it with its own markup/classes under `.cl-landing`. **Don't** reuse the real `Toast` component for the digest toast (the demo's toast has a list row variant that is not part of the Toast spec); mimic it with the demo's own classes.
- Entrance keyframes are CSS (`enter .24s`, `slide .28s`, `pop .22s`, `drop .24s`, `fadein .2s`, all `cubic-bezier(.2,.8,.2,1)`), as in `demo.css`. **Do not add another animation library for this.** GSAP already runs the landing's scroll reveals; keep them separate and don't animate the demo with GSAP or Anime.js.
- Colours are the existing tokens only (light and dark values are in the `.d-light` and `.d-dark` blocks in `demo.css` and match `index.css`). No glows, blobs, gradients or new colours. The avatars use `fill` (Ada), `ink` (Tunde) and `line` (Kemi).
- The landing page follows the site theme; if the landing doesn't support dark mode today, build light first and keep the dark variables ready.

### Suggested build
- `client/src/components/landing/ProductDemo.jsx` (desktop) and `ProductDemoPhone.jsx` (or one component with a `variant` prop), a `useDemoClock` hook (requestAnimationFrame, visibility, `document.hidden`, reduced motion, pause, seek), the script as one plain data/function module so timings live in one place, and styles in `client/src/styles/landing.css` under `.cl-landing`.
- Icons for the demo (pin, check, plus, send, calendar, pause/play): use existing `assets/icons`; if one is missing, stop and ask (repo rule).
- Add tests for the clock/script logic (the state at a few values of `t`, reset at the loop, frozen state at 14000).

### Parked (don't act; ask the owner)
- Tabs in the current product section: remove or keep?
- Landing dark mode: does the public page support it today?
- The "AI-generated" landing photography is still in use elsewhere on the page; not part of this work.
- Whether the stage-button seek should also pause the demo.
- Page weight: confirm the demo adds no new dependency and stays lazy-loaded with the landing route.

## 0e. Branch and commit workflow (owner, 5 Dec 2026)

One working branch, `redesign`, cut from `origin/main`. Not a branch per feature: the
earlier `feat/relay-spinner`, `feat/toast-glyph` and `docs/redesign-brief` pattern is
retired, and no other branch is created unless the owner asks.

- **One commit per feature or fix**, with a clear message. Never mix two features in one commit.
- **Claude never pushes.** When a piece is ready, Claude gives the owner the push command and
  the owner opens the PR.
- Merge on GitHub with **"Create a merge commit"**, never squash.
- **After each merge:** `git merge origin/main` on `redesign`, then the client tests and build.
- Never stage `.gitignore`, `skills-lock.json`, or the review-only `*-harness.*` files.

## 1. Why we're redesigning

The owner isn't satisfied with Conclave's UI: **it looks AI-ish** — like a generic, AI-generated app rather than a product with its own identity.

**Scope: a refinement, not a rebrand. Colours are off limits.** Every colour in the product (brand, neutrals, grounds, states, both themes) and the mark are intentional and stay exactly as they are. Do not change, "refine", warm up, or replace any colour value. The goal is to retouch the designs so they look **more sophisticated and professional**: better proportions, type, spacing, shape, detail and motion.

Every decision here is judged by one question: *does this make Conclave look more considered, or more like a template?*

## 2. Why it looks AI-ish today (evidence from the code)

- **Default shapes everywhere.** `rounded-xl` on buttons, inputs, modals and toasts; `rounded-full` pills; uniform soft shadows. Nothing in the geometry is specific to Conclave.
- **Trope details:**
  - The Toast's 4px coloured left edge (`border-l-4`).
  - The sign-in art panel's purple radial-gradient glows (`.auth-art`).
  - Initials on lavender circles.
  - Indigo used for nearly every accent.
- **Imagery.** The landing photos are AI-generated (`docs/LANDING_DESIGN.md`), with the generated-photo look.
- **Type is close to the default.** Inter Tight is Inter's sibling; the app scale is a generic 12/13/14/16/20.
- **Comments and code disagree on the canvas colour.** `index.css` comments say "warm paper `#f7f5f0`"; the values in use are `#f4f6fa` / `#0e121a`. The values in use are the source of truth; only the stale comments should be fixed, no colour changes.

What's genuinely good and should survive (behaviour, not looks):

- **Modal and Sheet** handle focus in and back, Escape, safe backdrop closing and scroll lock.
- **Toast** uses `role="alert"` vs `role="status"` correctly.
- **PopoverMenu** flips and clamps to stay on screen.
- **ThemeSwitch** is a proper radiogroup.
- **Badge** uses tabular numerals.
- **Dark theme** values are tuned separately, not inverted.
- **Reduced-motion** handling is in place.

## 3. Sources

- **Current design system (snapshot of today's UI):** https://claude.ai/artifact/HvygQPRCmd5nbZTdDWH3q2 — tokens, type, 16 component renditions, all 101 icons, contrast checks. If you can't open it, the same values are in `client/src/index.css`, `client/tailwind.config.js`, `client/src/styles/landing.css` and `client/src/components/ui/`.
- **Motion inspiration:** https://runintent.xyz/ homepage (section 5).
- **Skills to use** (installed in Claude Code): **shadcn**, **Motion**, **Anime.js**, plus any other installed skill that helps without adding AI/Claude vibe (e.g. frontend-design guidance). Roles are in section 6.

## 4. Decisions to make first (record the answer under each)

**D1/D2. Colour: FIXED, not up for decision (owner, 3 Dec 2026).** All colours are intentional and unchanged: brand `#4f46e5` (light), `#818cf8` (dark), `brand-fill` `#6555d9`, the neutrals/grounds (`#f4f6fa` canvas, `#0e121a` dark canvas, ink, muted, line), the success/warning/error tones, and the mark gradient `#8b80f6 → #5a50e2 → #3a32b1`. Nothing in this project changes a colour. Sophistication comes from type, shape, spacing, elevation, detail and motion.

**D3. Type.**

- Keep Inter Tight for the app, or pick a sans with more character?
- Keep Instrument Serif on the landing page or replace it?
- Does the app scale (tops out at 20px) need more range?
- Answer:

**D4. Shape language.** Replace the default "rounded-xl everything" with a deliberate geometry. For example, the radius steps could relate to the three-arc mark, or corners could be tighter with one signature shape. Decide the radius scale and where each step applies.

- Answer:

**D5. What shadcn is for.**

- Recommended: use it for behaviour (Radix primitives) and restyle completely with Conclave tokens. The stock shadcn look must never ship.
- Decide whether shadcn replaces the existing Modal, Sheet and PopoverMenu (they already work well), or only fills gaps (Tooltip, Dropdown, Dialog variants, Command, etc.).
- Answer:

**D6. Motion rules on the homepage.**

- `docs/LANDING_DESIGN.md` says there are no continuous animation loops; the Intent-style demos are loops. Choose:
  - (a) Allow loops.
  - (b) Loop only while in view and pause off-screen (recommended).
  - (c) Play once.
- Under `prefers-reduced-motion`, everything shows its final state, static.
- Answer:

**D7. Icons.** "Redesign most of the icons."

- Which stay?
- Does the new set keep the current spec (24 × 24 grid, 1.75px stroke, round caps/joins, currentColor)? Changing the spec usually means redrawing all 101, or the survivors look mismatched.
- Add a dedicated error glyph; the set currently has none.
- Answer:

**D8. Source of truth.** Penpot ("Conclave-Foundations"), the code, or the design system artifact? Pick one and keep the others in sync from it.

- Answer:

## 5. Homepage motion — what to take from runintent.xyz

The pattern there is **small scripted product demos that play by themselves**, not decoration.

- **Fake live chat window:**
  - The composer types a request letter by letter.
  - Replies arrive one at a time with an "N agents strategizing…" indicator and stacked avatars.
  - A fake cursor clicks a button, system pills appear, and a stage bar underneath steps through the flow. Then it loops.
- **Card widgets in a grid:**
  - A countdown ring.
  - A leaderboard whose bars fill and rows re-sort, with the winner lifting and getting a check.
  - A stepper whose circles pulse as each stage completes.
- **Counters** that tick up, and a "live" list where new items push in at the top.
- **Section edges** shaped like a torn mountain outline; content fades in on scroll; the hero is a looping strip of tall image cards with faded edges.

**For Conclave** — the chat demo fits better than it does for Intent, because Conclave *is* messaging. Script the real story:

1. Messages arrive in a room and someone types.
2. A **decision** gets recorded (it pins and gets a "Decided" state).
3. An **action item** is assigned to a person with a due date.
4. A **catch-up digest** summarises it.
5. A stage bar underneath shows Chat → Decide → Assign → Catch up.

**Don't copy:**

- The drifting blurred purple/peach colour blobs behind Intent's cards. That's an AI-vibe trope and worse for a purple brand.
- Their broken counter: the "fees earned" ticker overflowed to `$-118,077,597,553,497` after a few loops. Every looping counter must reset to its start value each cycle.

## 6. Tool roles (one job each)

| Tool | Job | Notes |
|---|---|---|
| **shadcn** | Accessible primitives, restyled | Works with the current stack: existing Tailwind v3 + React 18 apps keep getting v3 / React 18 components. Set `"tsx": false` in `components.json` so components arrive as `.jsx`. Theme only through Conclave tokens; no default `baseColor` look. |
| **Motion** | In-app motion | Toast enter/exit, list re-sorting (layout animations), presence, panels and sheets. |
| **Anime.js** | SVG-level animation | The new spinner/loader, icons that draw or morph, the homepage demo's cursor and timeline sequencing if it's clearer there. |
| **GSAP** (already installed) | Decide: keep for landing scroll only, or remove | Don't run three libraries for overlapping jobs; check bundle size after. |

## 7. Phases (after section 4 is answered)

1. **Foundations.** New tokens (type, radius, shadow, motion durations and easings; colour tokens stay as they are) in `client/src/index.css` + `tailwind.config.js`. Keep the channel format (`--color-x: R G B`) so Tailwind opacity modifiers keep working. Check contrast before moving on (section 9).
2. **Toast.** Redesign without the left stripe. Keep `role` / `aria-live` behaviour, the clickable-toast + dismiss-stops-propagation behaviour, and tones. Motion for enter/exit/stacking. Add the new error glyph.
3. **Spinner (owner wants to start here).** Replace the breathing-mark-with-halos loader. It's built from the unchanged three-arc mark and its gradient (D1). Anime.js fits naturally: the arcs can draw or gather. Its timing and easing become the motion reference for everything after it. It doesn't depend on D3–D4, so it can start right away. Keep `role="status"`, the label, and a full reduced-motion fallback.
4. **Icons.** Per D7: draw the new set to one spec. Keep file names (`client/src/assets/icons/<name>.svg`) and the sprite so imports don't break. Update `icons/README.md`.
5. **Other primitives (proposal, needs owner approval first).** Restyle Button, Badge, Input/Textarea/Select/PasswordInput, Avatar, Tabs, ThemeSwitch, Modal, Sheet, PopoverMenu, Skeleton, EmptyState to the new foundations. Swap in shadcn where D5 says so.
6. **Homepage.** Build the scripted room demo (section 5) and the other motion, per D6.
6b. **Auth pages' left panel** (`/register`, and sign-in, which uses the same `.auth-art` panel; live at https://conclave.com.ng/register). Owner wants this animated — scheduled for later, after the foundations.
   - Today it is the trope set from section 2: purple radial-gradient glows, a letter-spaced uppercase label ("YOUR PEOPLE. YOUR SPACE."), a tightly tracked bold headline, and two chat bubbles filled with grey placeholder bars.
   - Plan: replace the placeholder bubbles with a short real exchange that plays out, driven by the **same scripted-demo engine as the homepage**. Build it once, configure it per page.
   - The glow background goes per section 8. The right-hand form keeps its behaviour, with fields restyled to the new foundations.
   - Respect `prefers-reduced-motion`, and keep the panel decorative (`aria-hidden`) so it never competes with the form for focus or screen-reader attention.
7. **Design system.** Update the design system artifact to the new tokens, components and icons so it matches the shipped UI.

Show the owner each phase before starting the next.

## 8. Rules: no AI vibe, no Claude vibe

- Colours are fixed (D1/D2). Use the existing tokens only; don't introduce new colours, tints or gradients.
- No blue-purple gradients, glows, or drifting blurred colour blobs; no glassmorphism / frosted panels.
- No coloured left-border accent cards (including the current Toast).
- No sparkle ✨ icons for "smart" features, no emoji in system UI, no robot mascots.
- No stock shadcn look: uniform zinc cards, identical `rounded-lg` borders, default shadows.
- No AI-generated stock-style photography for new imagery without the owner's sign-off.
- Copy: sentence case, verbs on buttons, errors that say how to fix them, no exclamation marks, no "Oops", no "Let's…" or "Supercharge…" marketing voice.

## 9. Keep and check (non-negotiable)

- Text contrast ≥ 4.5:1 (≥ 3:1 for large text, icons, control borders and focus rings) in **both themes**. Today's input border (`line`, ~1.2:1) is below 3:1; colours are fixed, so make it visible through other means (e.g. border width or a focus/hover treatment) and don't change the token.
- Visible focus on everything focusable.
- `prefers-reduced-motion`: no movement, final states shown.
- Layout holds 320px–1920px; breakpoints `md` 768, `lg` 1280.
- Keep the component behaviours listed at the end of section 2.
- `npm run check` passes; run the Playwright suites touched by a change.
