import { useCallback, useEffect, useRef, useState } from "react";
import { FROZEN_T, LOOP_MS } from "@/components/landing/demoScript";

/**
 * Drives the landing demo's clock.
 *
 * Runs only when it is worth running: at least a quarter of the demo on
 * screen, the tab visible, and the user not asking for reduced motion. A
 * looping animation that keeps ticking in a background tab is pure battery
 * cost, and one that plays off screen is never seen at all.
 *
 * The per-frame step is clamped to 200 ms. A throttled or backgrounded tab
 * hands back a enormous delta on its first frame, and without the clamp the
 * story would jump several beats forward the moment someone returns to it.
 *
 * @param {object} [options]
 * @param {boolean} [options.enabled] - false stops the clock entirely
 * @returns {{t: number, playing: boolean, reduced: boolean, toggle: () => void,
 *   seek: (ms: number) => void, ref: React.RefObject<HTMLElement>}}
 */
export default function useDemoClock({ enabled = true } = {}) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [t, setT] = useState(0);

  // Read by the frame loop; kept in refs so changing them never restarts it.
  const visible = useRef(false);
  const playingRef = useRef(playing);
  const reducedRef = useRef(reduced);
  playingRef.current = playing;
  reducedRef.current = reduced;

  // Answer live, so toggling the OS setting takes effect without a reload.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      visible.current = true;
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        visible.current = last ? last.isIntersecting : true;
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enabled || reduced) return undefined;
    let frame = 0;
    let last = performance.now();

    const tick = (now) => {
      const step = Math.min(now - last, 200);
      last = now;
      if (playingRef.current && visible.current && !document.hidden) {
        setT((previous) => (previous + step) % LOOP_MS);
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, reduced]);

  const toggle = useCallback(() => setPlaying((value) => !value), []);
  const seek = useCallback((ms) => {
    setT(ms);
    setPlaying(true);
  }, []);

  return {
    t: reduced ? FROZEN_T : t,
    playing,
    reduced,
    toggle,
    seek,
    ref,
  };
}
