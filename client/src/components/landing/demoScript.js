/**
 * The landing product demo's script.
 *
 * The whole demo is a pure function of one clock `t`: every element's
 * visibility, typed text and position is derived here, nothing is driven by
 * its own timer. That is what makes it seekable from the stage buttons,
 * pausable, deterministic in tests, and trivial to freeze for reduced motion.
 *
 * Timings come from section 0d of docs/REDESIGN_BRIEF.md. Change them here and
 * nowhere else.
 */

/** Story runs to 15000; the tail is the fade-out and a blank beat before the wrap. */
export const LOOP_MS = 16500;
export const STORY_MS = 15000;

/** Chat, Decide, Assign, Catch up. */
export const STAGES = [0, 5200, 7600, 11000, 15000];
export const STAGE_NAMES = ["Chat", "Decide", "Assign", "Catch up"];

/** The state reduced motion and the no-JS fallback freeze on. */
export const FROZEN_T = 14000;

const ACTION_TITLE = "Write the launch announcement";
const TYPE_START = 8300;
const TYPE_MS = 1100;

/**
 * Cursor resting places, in the demo's own pixel space. The desktop cursor is
 * an arrow whose point is its origin; the phone's is a 36px tap circle, so it
 * is offset by half its width to sit under the finger.
 */
const POINTS = {
  desktop: { start: [560, 520], a: [522, 417], b: [722, 379], offset: 0 },
  phone: { start: [300, 745], a: [134, 379], b: [129, 493], offset: 18 },
};

/** Which stage `t` falls in. */
export function stageIndex(t) {
  for (let i = 0; i < 4; i += 1) if (t < STAGES[i + 1]) return i;
  return 3;
}

/**
 * Every value the demo renders, for one instant.
 *
 * @param {number} t - clock position in ms, 0 to LOOP_MS
 * @param {object} [options]
 * @param {"desktop"|"phone"} [options.variant]
 * @param {boolean} [options.still] - reduced motion or frozen: hold the end
 *   state of the current stage and run nothing that moves
 * @returns {object}
 */
export function demoState(t, { variant = "desktop", still = false } = {}) {
  const between = (from, to) => t >= from && t < to;
  const P = POINTS[variant] ?? POINTS.desktop;
  const current = stageIndex(t);

  const stages = STAGE_NAMES.map((label, i) => {
    let progress;
    if (i < current) progress = 1;
    else if (i > current) progress = 0;
    else
      progress = Math.min(
        1,
        Math.max(0, (t - STAGES[i]) / (STAGES[i + 1] - STAGES[i])),
      );
    // Frozen, a half-filled bar reads as "stuck" rather than "stopped here".
    if (still && i === current) progress = 1;
    return {
      label,
      number: `0${i + 1}`,
      isCurrent: i === current,
      progress,
      seekTo: STAGES[i] + (i === 0 ? 0 : 1),
    };
  });

  const typedCount = Math.max(
    0,
    Math.min(
      ACTION_TITLE.length,
      Math.round(((t - TYPE_START) / TYPE_MS) * ACTION_TITLE.length),
    ),
  );

  const pressOne = between(6100, 6250);
  const pressTwo = between(8000, 8150);

  let [cursorX, cursorY] = P.start;
  if (t >= 5300) [cursorX, cursorY] = P.a;
  if (t >= 7200) [cursorX, cursorY] = P.b;

  return {
    // Everything resets on the wrap: the fade is the only thing that survives 15000.
    isResetting: t >= STORY_MS,
    stages,
    currentStage: current,

    typingAda1: between(400, 1300),
    messageOne: t >= 1300,
    typingTunde: between(2000, 2900),
    messageTwo: t >= 2900,
    typingAda2: between(3600, 4500),
    messageThree: t >= 4500,

    toolbar: between(5700, 6350),
    toolbarDown: pressOne,
    quickAction: between(5200, 6250),
    quickActionDown: pressOne,
    pinned: t >= 6250,
    decision: t >= 6450,

    addDown: pressTwo,
    quickActionTwo: between(7000, 8150),
    action: t >= 8200,
    typed: ACTION_TITLE.slice(0, typedCount),
    caret: between(8200, 9650) && !still,
    assignee: t >= 9700,
    due: t >= 10100,

    preparing: between(11200, 12200),
    digest: t >= 12200,

    ringOne: between(6100, 6550),
    ringTwo: between(8000, 8450),
    ringOneAt: [P.a[0] + 2, P.a[1] + 2],
    ringTwoAt: [P.b[0] + 2, P.b[1] + 2],

    cursorVisible: between(5000, 10700),
    cursorDown: pressOne || pressTwo,
    cursorAt: [cursorX - P.offset, cursorY - P.offset],
  };
}

/** What a screen reader is told instead of the decorative demo. */
export const DEMO_DESCRIPTION =
  "A short looping product demo. In the Product launch room, Ada asks if the " +
  "new onboarding ships Thursday, Tunde says QA is clean, and Ada confirms. " +
  "Her message becomes a decision, Ship onboarding on Thursday. An action " +
  "item, Write the launch announcement, is assigned to Ada, due Wednesday. A " +
  "catch-up digest then summarises 1 decision and 1 action item.";
