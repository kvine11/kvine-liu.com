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

// How far a flight pulls back at its middle: a little between neighbours,
// more when it crosses a wall into the next section, so the wall's name shows.
export const HUMP = { near: 0.12, across: 0.38 };

/**
 * The camera at a point along the route: between stop i's target and the
 * next's, eased, with the zoom mixed in log space so falling inward feels even,
 * and pulled back mid-flight (HUMP), like a camera lifting to travel.
 * Returns { i, e, x, z, s, fx, fy }, `e` being the eased share of the flight.
 */
export function pose(stops, p) {
  const i = Math.min(stops.length - 1, Math.floor(p));
  const a = stops[i].target;
  const next = stops[i + 1] ?? stops[i];
  const b = next.target;
  const e = ease(p - i);
  const lift = 1 - (next.ring === stops[i].ring ? HUMP.near : HUMP.across) * Math.sin(Math.PI * e);
  return {
    i,
    e,
    x: mix(a.x, b.x, e),
    z: mix(a.z, b.z, e),
    s: Math.exp(mix(Math.log(a.s), Math.log(b.s), e)) * lift,
    fx: mix(a.fx, b.fx, e),
    fy: mix(a.fy, b.fy, e),
  };
}

// A stop's card: the element itself, or the [data-card] inside it.
const cardOf = (el) => (el.matches("[data-card]") ? el : el.querySelector("[data-card]"));

// A click's flight, in ms: the card you leave fades, then the page jumps to the
// new stop unseen, and its card fades in as the camera settles.
const LEAVE = 240;
const ARRIVE = 0.65; // share of the flight
const clamp = (t) => Math.min(1, Math.max(0, t));

/**
 * One direct move from camera `a` to camera `b`, `t` from 0 to 1. It pulls
 * back only as far as it takes to keep both places in view, so a short hop
 * stays close and nothing in between is visited.
 */
export function fly(a, b, t) {
  const e = ease(t);
  const between = Math.sqrt(a.s * b.s);
  const both = 500 / (Math.hypot(a.x - b.x, a.z - b.z) || 1);
  const lift = Math.log(Math.min(1, Math.max(0.4, both / between)));
  return {
    x: mix(a.x, b.x, e),
    z: mix(a.z, b.z, e),
    s: Math.exp(mix(Math.log(a.s), Math.log(b.s), e) + lift * Math.sin(Math.PI * e)),
    fx: mix(a.fx, b.fx, e),
    fy: mix(a.fy, b.fy, e),
  };
}

/**
 * Runs the camera: the scroll sets where along the route it should be, and it
 * glides there (a damped follow, so a flick of the wheel becomes a slow
 * flight). Each frame `apply` gets the camera, and each stop's card fades and rises
 * with the flight, in as the camera arrives, out as it leaves.
 * A link to a stop, or any jump past one (back, forward), flies straight
 * there instead (`fly`). With reduced motion links are left to the browser.
 */
export function useCamera(stops, apply) {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    let frame = 0;
    let shown = null; // where along the route the camera is
    let aimed = 0; // where the scroll was, last frame
    let flight = null;
    let cam = null;
    let last = 0;
    let els = [];
    const lit = stops.map(() => 0); // each card's opacity

    const measure = () => {
      els = stops.map((stop) => document.getElementById(stop.id));
      return els.map((el) => (el ? el.getBoundingClientRect().top + window.scrollY : Infinity));
    };

    const light = (k, o) => {
      lit[k] = o;
      const card = els[k] && cardOf(els[k]);
      // With reduced motion the camera cuts, and every card stays shown.
      if (!card || reduce) return;
      card.style.opacity = o.toFixed(3);
      card.style.transform = o > 0.995 ? "" : `translateY(${((1 - o) * 28).toFixed(1)}px) scale(${(0.97 + 0.03 * o).toFixed(4)})`;
    };

    const draw = (p) => {
      cam = pose(stops, p);
      apply(cam);
      stops.forEach((_, k) => light(k, k === cam.i ? 1 - cam.e : k === cam.i + 1 ? cam.e * cam.e : 0));
    };

    const start = (to, jumped) => {
      const from = { ...cam };
      const far = Math.hypot(from.x - stops[to].target.x, from.z - stops[to].target.z);
      flight = { to, from, jumped, lit: [...lit], t0: performance.now(), ms: Math.min(1500, 1000 + far * 2) };
    };

    // The hero has no card, so the whole of it fades.
    const hero = (o) => {
      const el = els[0];
      if (el && !cardOf(el)) el.style.opacity = o === 1 ? "" : o.toFixed(3);
    };

    const flying = (now) => {
      const { to, from, t0, ms } = flight;
      const t = clamp((now - t0) / ms);
      const out = 1 - clamp((now - t0) / LEAVE);
      const into = ease(clamp((t - ARRIVE) / (1 - ARRIVE)));
      if (!flight.jumped && out === 0) {
        flight.jumped = true;
        els[to]?.scrollIntoView({ behavior: "instant" });
      }
      cam = fly(from, stops[to].target, t);
      apply(cam);
      const at = (k) => (k === to && flight.jumped ? into : flight.lit[k] * out);
      stops.forEach((_, k) => light(k, at(k)));
      hero(flight.jumped ? (to === 0 ? into : 1) : out);
      if (t < 1) return;
      shown = aimed = to;
      flight = null;
      hero(1);
    };

    const tick = (now) => {
      frame = 0;
      const tops = measure();
      // The list is hidden behind the world: start afresh when it's back.
      if (!els[0]?.getClientRects().length) {
        shown = flight = null;
        last = 0;
        return;
      }
      if (flight) {
        flying(now);
        return schedule();
      }
      const target = progress(tops, window.scrollY, window.innerHeight, reduce);
      if (!reduce && shown !== null && Math.abs(target - aimed) > 1.5) {
        start(Math.round(target), true);
        return schedule();
      }
      aimed = target;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1;
      last = now;
      // First frame and reduced motion jump straight there; otherwise glide.
      shown = shown === null || reduce ? target : mix(shown, target, 1 - Math.exp(-dt / LAG));
      if (Math.abs(target - shown) < 0.0005) shown = target;
      draw(shown);
      if (shown !== target) schedule();
      else last = 0;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // The stop to fly to for an element: a stop, a wall (its first stop), or
    // something inside a stop. -1 for none, or when the camera is already there.
    const stopFor = (goal) => {
      if (shown === null && !flight) return -1; // the list is hidden
      const to = els.findIndex((el) => el && (goal.contains(el) || el.contains(goal)));
      return !flight && Math.abs(shown - to) < 0.02 ? -1 : to;
    };

    // Back and forward go to the stop the address names, or the start.
    const back = () => {
      const goal = document.getElementById(window.location.hash.slice(1)) ?? els[0];
      const to = reduce || !goal ? -1 : stopFor(goal);
      if (to < 0) return;
      start(to, false);
      schedule();
    };

    const click = (e) => {
      if (reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const id = e.target.closest?.('a[href^="#"]')?.getAttribute("href").slice(1);
      const goal = id && document.getElementById(id);
      const to = goal ? stopFor(goal) : -1;
      if (to < 0) return;
      e.preventDefault();
      if (window.location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
      els[to].focus({ preventScroll: true });
      goal.focus({ preventScroll: true });
      start(to, false);
      schedule();
    };

    tick(0);
    // Showing the list again changes the page's height, not the window's.
    const grown = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    grown?.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("popstate", back);
    document.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(frame);
      grown?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("popstate", back);
      document.removeEventListener("click", click);
    };
  }, [stops, apply]);
}
