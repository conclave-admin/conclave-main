import { useEffect, useId, useRef } from "react";
import { animate, cubicBezier } from "animejs";
import useMediaQuery from "@/hooks/useMediaQuery";

/**
 * "Relay" — the brand mark's three arcs chase each other clockwise, the front
 * one leaving first. Each arc stretches forward as it leaves, its tail catches
 * up a beat later, then it squashes gently as it lands back in the mark. The
 * logo reassembles on every lap.
 *
 * Spec: docs/REDESIGN_BRIEF.md section 0b (owner-decided, 3 Dec 2026).
 *
 * The resting state is also the reduced-motion state, so nothing is lost when
 * motion is off.
 *
 * KNOWN GAP, awaiting the owner (parked in section 0b). The brief calls the
 * resting state "= the logo", but the values it fixes as the source of truth
 * don't quite reproduce assets/brand/logo.svg. Solving that file's three arc
 * commands gives a ring centred (108, 96), r=72, with three *equal* 60deg
 * arcs starting at 50/150/250deg. The brief instead centres the ring at
 * (96, 96) with sweeps of 57.2/71.2/57.2deg, so the resting mark sits 12
 * units left of the real one and its arcs are unevenly weighted (64% overlap
 * when rendered against the logo).
 *
 * The brief's values are implemented here as written, because the brief names
 * them the source of truth. To switch to the exact mark, change MARK_CX to 108
 * and ARCS to a dash of 60 at offsets -250, -150, -50; nothing else moves, as
 * the keyframe deltas below are relative to whatever rest each arc starts at.
 */

/** Milliseconds per lap. The one tuning knob — everything else scales off it. */
const LOOP_MS = 3000;

const EASE = cubicBezier(0.7, 0, 0.3, 1);

/** Matches the circles' pathLength, so dash units read as degrees. */
const PATH_LENGTH = 360;

/** Ring centre. 96 per the brief; the real mark is centred 108 (see above). */
const MARK_CX = 96;

/**
 * Resting dash/offset per arc, plus each arc's share of the stagger.
 * Stagger is a fraction of LOOP_MS (0.18s and 0.36s at 3s) so it scales when
 * the duration is tuned. A one-time delay is enough: every lap is the same
 * length, so the arcs hold their phase offset forever.
 */
const ARCS = [
  { dash: 57.2, offset: -259.4, stagger: 0 },
  { dash: 71.2, offset: -144.4, stagger: 0.06 },
  { dash: 57.2, offset: -43.4, stagger: 0.12 },
];

/**
 * Keyframes as deltas from each arc's own resting values: [stop, dash, offset].
 * One table drives all three arcs — arc 2's "+14" dash is already carried in
 * its resting dash, so the deltas are shared.
 *
 * Every arc travels exactly -360 over the loop, so the last frame lands on the
 * resting state one full lap along. On a pathLength=360 path an offset of
 * -619.4 renders identically to -259.4, which is what makes the loop seamless.
 */
const STOPS = [
  ["0%", 0, 0],
  ["22%", 0, 0],
  ["40%", 30, -4],
  ["58%", 34, -120],
  ["80%", 12, -318],
  ["92%", 3, -352],
  ["100%", 0, -360],
];

const ARC_KEYFRAMES = ARCS.map((arc) =>
  Object.fromEntries(
    STOPS.map(([at, dashDelta, offsetDelta]) => [
      at,
      { dash: arc.dash + dashDelta, off: arc.offset + offsetDelta },
    ]),
  ),
);

const dasharray = (dash) => `${dash} ${PATH_LENGTH - dash}`;

/**
 * @param {object} props
 * @param {boolean} [props.fullPage] - fill the viewport height
 * @param {string}  [props.label] - announced, and shown unless labelHidden
 * @param {number}  [props.size] - 16 inline, 20 in buttons, 32 panel, 40 with
 *   a label, 48 page
 * @param {boolean} [props.inline] - lay out inline instead of as a centred block
 * @param {boolean} [props.labelHidden] - keep the label for screen readers only
 * @param {boolean} [props.monochrome] - draw in currentColor instead of the
 *   mark gradient, for use on the primary filled button
 * @param {boolean} [props.liquid] - the goo filter that merges adjacent arcs.
 *   Defaults to on at 32px and up: at 16-20px a stdDeviation=9 blur is under a
 *   pixel on screen, so it costs a filter pass for an effect nobody can see.
 */
export default function Spinner({
  fullPage = false,
  label = "Loading",
  size = 40,
  inline = false,
  labelHidden = inline,
  monochrome = false,
  liquid,
}) {
  const arcRefs = useRef([]);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  // React's useId contains colons, which break url(#...) references.
  const uid = useId().replace(/:/g, "");
  const gradientId = `relay-gradient-${uid}`;
  const gooId = `relay-goo-${uid}`;

  const useLiquid = liquid ?? size >= 32;

  useEffect(() => {
    // Reduced motion: leave the arcs at rest, which is the logo itself.
    if (reduceMotion) return undefined;

    // anime.js pauses its engine while the tab is hidden by default
    // (engine.pauseOnDocumentHidden), so no visibility handling is needed here.
    const animations = arcRefs.current.map((el, i) => {
      if (!el) return null;
      const arc = ARCS[i];
      const state = { dash: arc.dash, off: arc.offset };

      return animate(state, {
        keyframes: ARC_KEYFRAMES[i],
        duration: LOOP_MS,
        delay: arc.stagger * LOOP_MS,
        ease: EASE,
        loop: true,
        onUpdate: () => {
          el.setAttribute("stroke-dasharray", dasharray(state.dash));
          el.setAttribute("stroke-dashoffset", String(state.off));
        },
      });
    });

    return () => animations.forEach((animation) => animation?.revert());
  }, [reduceMotion]);

  const wrapperClass = inline
    ? "relay-spinner inline-flex items-center gap-2"
    : `relay-spinner flex flex-col items-center justify-center gap-4 ${
        fullPage ? "min-h-screen" : "min-h-40"
      }`;

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <svg
        viewBox="0 0 192 192"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        className="shrink-0 overflow-visible"
      >
        <defs>
          {!monochrome && (
            <linearGradient
              id={gradientId}
              gradientUnits="userSpaceOnUse"
              x1="172"
              y1="8"
              x2="28"
              y2="184"
            >
              <stop offset="0" stopColor="#8b80f6" />
              <stop offset=".5" stopColor="#5a50e2" />
              <stop offset="1" stopColor="#3a32b1" />
            </linearGradient>
          )}
          {useLiquid && (
            // Widened region so a stdDeviation=9 blur isn't clipped by the
            // default -10%/120% filter box.
            <filter
              id={gooId}
              x="-25%"
              y="-25%"
              width="150%"
              height="150%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="over" />
            </filter>
          )}
        </defs>
        <g
          fill="none"
          stroke={monochrome ? "currentColor" : `url(#${gradientId})`}
          strokeWidth="32"
          strokeLinecap="round"
          filter={useLiquid ? `url(#${gooId})` : undefined}
        >
          {ARCS.map((arc, i) => (
            <circle
              key={arc.offset}
              ref={(el) => {
                arcRefs.current[i] = el;
              }}
              cx={MARK_CX}
              cy="96"
              r="72"
              pathLength={PATH_LENGTH}
              strokeDasharray={dasharray(arc.dash)}
              strokeDashoffset={arc.offset}
            />
          ))}
        </g>
      </svg>
      <span className={labelHidden ? "sr-only" : "text-label text-muted"}>
        {label}
      </span>
    </div>
  );
}
