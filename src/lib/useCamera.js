import { useEffect } from "react";
import { prefersReducedMotion } from "./view";
import { LINE } from "./useInView";

// A gentle ease, slow out of each stop and slow into the next.
const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const mix = (a, b, t) => a + (b - a) * t;

// How long the camera takes to catch up with the scroll (time constant, s).
const LAG = 0.3;

/**
 * Where along the route the scroll is, as one number: stop i plus how far the
 * flight to stop i + 1 has got (0–1). The flight takes the last `travel` px
 * before the next stop's element reaches the reading line. With reduced
 * motion it's whole numbers only, so the camera cuts.
 */
export function progress(tops, scrollY, viewport, reduce) {
  const line = scrollY + LINE;
  let i = 0;
  for (let k = 0; k < tops.length; k++) if (tops[k] <= line) i = k;
  if (reduce || i + 1 >= tops.length) return i;
  const travel = viewport * 0.9;
  return i + Math.min(1, Math.max(0, (line - (tops[i + 1] - travel)) / travel));
}

/**
 * The camera at a point along the route: between stop i's target and the
 * next's, eased, with the zoom mixed in log space so falling inward feels even.
 * Returns { i, e, x, z, s, fx, fy }, `e` being the eased share of the flight.
 */
export function pose(stops, p) {
  const i = Math.min(stops.length - 1, Math.floor(p));
  const a = stops[i].target;
  const b = (stops[i + 1] ?? stops[i]).target;
  const e = ease(p - i);
  return {
    i,
    e,
    x: mix(a.x, b.x, e),
    z: mix(a.z, b.z, e),
    s: Math.exp(mix(Math.log(a.s), Math.log(b.s), e)),
    fx: mix(a.fx, b.fx, e),
    fy: mix(a.fy, b.fy, e),
  };
}

// A stop's card: the element itself, or the [data-card] inside it.
const cardOf = (el) => (el.matches("[data-card]") ? el : el.querySelector("[data-card]"));

/**
 * Runs the camera: the scroll sets where along the route it should be, and it
 * glides there (a damped follow, so a flick of the wheel becomes a slow
 * flight). Each frame `apply` gets the camera, and each stop's card fades and rises
 * with the flight, in as the camera arrives, out as it leaves.
 */
export function useCamera(stops, apply) {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    let frame = 0;
    let shown = null;
    let last = 0;
    let els = [];

    const measure = () => {
      els = stops.map((stop) => document.getElementById(stop.id));
      return els.map((el) => (el ? el.getBoundingClientRect().top + window.scrollY : Infinity));
    };

    const draw = (p) => {
      const cam = pose(stops, p);
      apply(cam);
      els.forEach((el, k) => {
        const card = el && cardOf(el);
        if (!card) return;
        // With reduced motion the camera cuts, and every card stays shown.
        if (reduce) return;
        const o = k === cam.i ? 1 - cam.e : k === cam.i + 1 ? cam.e * cam.e : 0;
        card.style.opacity = o.toFixed(3);
        card.style.transform = o > 0.995 ? "" : `translateY(${((1 - o) * 28).toFixed(1)}px) scale(${(0.97 + 0.03 * o).toFixed(4)})`;
      });
    };

    const tick = (now) => {
      frame = 0;
      const target = progress(measure(), window.scrollY, window.innerHeight, reduce);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1;
      last = now;
      // First frame and reduced motion jump straight there; otherwise glide.
      shown = shown === null || reduce ? target : mix(shown, target, 1 - Math.exp(-dt / LAG));
      if (Math.abs(target - shown) < 0.0005) shown = target;
      draw(shown);
      if (shown !== target) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    tick(0);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [stops, apply]);
}
