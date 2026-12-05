import test from "node:test";
import assert from "node:assert/strict";
import {
  FROZEN_T,
  LOOP_MS,
  STAGES,
  STORY_MS,
  demoState,
  stageIndex,
} from "../src/components/landing/demoScript.js";

// The landing demo is a pure function of one clock. That is the whole point of
// the design: if `demoState(t)` is right, the demo is right, and it can be
// seeked, paused and frozen without any of those paths having their own logic.

test("each stage boundary selects the stage that starts there", () => {
  assert.equal(stageIndex(0), 0);
  assert.equal(stageIndex(5199), 0);
  assert.equal(stageIndex(5200), 1); // Decide starts exactly here
  assert.equal(stageIndex(7599), 1);
  assert.equal(stageIndex(7600), 2);
  assert.equal(stageIndex(10999), 2);
  assert.equal(stageIndex(11000), 3);
  // Past the story the last stage stays selected rather than wrapping early.
  assert.equal(stageIndex(STORY_MS), 3);
  assert.equal(stageIndex(LOOP_MS), 3);
});

test("the chat beats arrive in order and never un-arrive", () => {
  const atStart = demoState(0);
  assert.equal(atStart.messageOne, false);
  assert.equal(atStart.typingAda1, false);

  assert.equal(demoState(800).typingAda1, true, "Ada types before she speaks");
  assert.equal(demoState(800).messageOne, false);

  // A typing indicator must stop the moment its message lands.
  assert.equal(demoState(1300).typingAda1, false);
  assert.equal(demoState(1300).messageOne, true);

  assert.equal(demoState(2400).typingTunde, true);
  assert.equal(demoState(2900).messageTwo, true);
  assert.equal(demoState(4500).messageThree, true);

  // Messages persist to the end of the story; nothing disappears mid-loop.
  const late = demoState(14000);
  assert.equal(late.messageOne, true);
  assert.equal(late.messageTwo, true);
  assert.equal(late.messageThree, true);
});

test("the decision is pinned before the card appears, not after", () => {
  assert.equal(demoState(6000).pinned, false);
  assert.equal(demoState(6000).decision, false);
  assert.equal(demoState(6250).pinned, true, "the message pins on the click");
  assert.equal(
    demoState(6250).decision,
    false,
    "the card follows the pin, it does not precede it",
  );
  assert.equal(demoState(6450).decision, true);
});

test("the action title types out and the caret stops when it is done", () => {
  assert.equal(demoState(8200).typed, "");
  const mid = demoState(8850).typed;
  assert.ok(mid.length > 0 && mid.length < 29, `partway through, got "${mid}"`);
  assert.ok(
    "Write the launch announcement".startsWith(mid),
    "typing is a prefix of the title, never scrambled",
  );
  assert.equal(demoState(9400).typed, "Write the launch announcement");
  assert.equal(demoState(9400).caret, true);
  assert.equal(demoState(9650).caret, false, "the caret stops blinking");

  // Chips land after the title, in order.
  assert.equal(demoState(9650).assignee, false);
  assert.equal(demoState(9700).assignee, true);
  assert.equal(demoState(10050).due, false);
  assert.equal(demoState(10100).due, true);
});

test("the digest replaces the preparing toast rather than joining it", () => {
  assert.equal(demoState(11000).preparing, false);
  assert.equal(demoState(11500).preparing, true);
  assert.equal(demoState(11500).digest, false);
  assert.equal(demoState(12200).preparing, false, "only one toast at a time");
  assert.equal(demoState(12200).digest, true);
});

test("nothing accumulates across the loop", () => {
  // At the wrap the stage container fades, then t returns to 0 and every
  // element must be back to its starting state. A leak here would show as a
  // second copy of the story on the next lap.
  assert.equal(demoState(STORY_MS).isResetting, true);
  assert.equal(demoState(STORY_MS - 1).isResetting, false);

  const wrapped = demoState(0);
  for (const key of [
    "messageOne",
    "messageTwo",
    "messageThree",
    "pinned",
    "decision",
    "action",
    "assignee",
    "due",
    "preparing",
    "digest",
    "isResetting",
  ]) {
    assert.equal(wrapped[key], false, `${key} should be clear at t=0`);
  }
  assert.equal(wrapped.typed, "");
  assert.equal(wrapped.currentStage, 0);
});

test("the frozen state shows a finished story with nothing moving", () => {
  const frozen = demoState(FROZEN_T, { still: true });

  // Everything the reduced-motion reader should see.
  assert.equal(frozen.decision, true);
  assert.equal(frozen.action, true);
  assert.equal(frozen.typed, "Write the launch announcement");
  assert.equal(frozen.assignee, true);
  assert.equal(frozen.due, true);
  assert.equal(frozen.digest, true);
  assert.equal(frozen.currentStage, 3, "the stage bar rests on step 4");

  // And nothing that implies movement.
  assert.equal(frozen.caret, false, "a blinking caret is motion");
  assert.equal(frozen.cursorVisible, false, "no cursor in the frozen state");
  assert.equal(frozen.ringOne, false);
  assert.equal(frozen.ringTwo, false);
  assert.equal(frozen.isResetting, false);

  // The current stage reads as complete, not as stopped half way.
  assert.equal(frozen.stages[3].progress, 1);
});

test("stage progress fills across its own stage only", () => {
  const mid = demoState(STAGES[1] + (STAGES[2] - STAGES[1]) / 2);
  assert.equal(mid.stages[0].progress, 1, "earlier stages are full");
  assert.ok(Math.abs(mid.stages[1].progress - 0.5) < 0.01);
  assert.equal(mid.stages[2].progress, 0, "later stages are empty");
  assert.equal(mid.stages[1].isCurrent, true);
  assert.equal(mid.stages[0].isCurrent, false);
});

test("seeking a stage lands inside it, not on its boundary", () => {
  // Stage 0 starts at 0; the rest start one tick in so the first frame of the
  // stage is unambiguously inside it.
  const { stages } = demoState(0);
  assert.equal(stages[0].seekTo, 0);
  assert.equal(stages[1].seekTo, STAGES[1] + 1);
  for (const [i, stage] of stages.entries()) {
    assert.equal(
      stageIndex(stage.seekTo),
      i,
      `seeking ${stage.label} should select ${stage.label}`,
    );
  }
});

test("the phone variant offsets the tap circle so it sits under the finger", () => {
  const desktop = demoState(6000, { variant: "desktop" });
  const phone = demoState(6000, { variant: "phone" });
  // Same instant, same story beats, different pointer geometry.
  assert.equal(desktop.pinned, phone.pinned);
  assert.notDeepEqual(desktop.cursorAt, phone.cursorAt);
  // The 36px tap circle is offset by half its width; the arrow is not.
  assert.deepEqual(phone.cursorAt, [134 - 18, 379 - 18]);
  assert.deepEqual(desktop.cursorAt, [522, 417]);
});
