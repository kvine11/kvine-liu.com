// The site's one background track, shared by both views (design: 3d-improvements §7).
// On by default, quietly; turning it off is remembered. Nothing is created or
// downloaded before the first start, and browsers only let sound start from a
// gesture, so it begins at the visitor's first click or key press.
import { useSyncExternalStore } from "react";

export const TRACK = "/audio/red-swan-lofi.mp3";
// Renamed when the default turned on, so an "off" saved under the old default is forgotten.
const KEY = "music-v2";
const VOLUME = 0.25; // light, ambient: under the page, not over it
const FADE_S = 1;

let state = { on: read(), status: "idle" }; // status: idle | playing | blocked | error
const listeners = new Set();
let audio = null;
let gain = null;
let ctx = null;
let armed = false;

function read() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true; // storage can throw in private modes
  }
}

function write(on) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // not remembered, but still works this visit
  }
}

function set(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const getSnapshot = () => state;
export const useMusic = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

// Built on first start, inside a gesture. Web Audio carries the fades because
// iOS Safari ignores audio.volume.
function build() {
  audio = new Audio();
  audio.src = TRACK;
  audio.loop = true;
  audio.preload = "none";
  audio.addEventListener("error", () => set({ on: false, status: "error" }));
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (AC) {
    ctx = new AC();
    gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
  }
}

function ramp(to) {
  if (!gain) return void (audio.volume = to);
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + FADE_S);
}

async function start() {
  if (!audio) build();
  try {
    await ctx?.resume();
    await audio.play();
    ramp(VOLUME);
    disarm();
    set({ status: "playing" });
  } catch (err) {
    // No gesture yet: wait for one. Anything else is a real failure.
    if (err?.name === "NotAllowedError") {
      arm();
      set({ status: "blocked" });
    } else set({ on: false, status: "error" });
  }
}

let stopTimer = null;
function stop() {
  if (!audio) return;
  ramp(0);
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => !state.on || document.hidden ? audio.pause() : null, FADE_S * 1000);
  set({ status: "idle" });
}

export function toggle() {
  const on = !state.on;
  write(on);
  set({ on, status: on ? state.status : "idle" });
  clearTimeout(stopTimer);
  if (on) start();
  else {
    disarm();
    stop();
  }
}

// A remembered "on" starts at the first click or key press. Phones don't
// count pointerdown as a gesture that may start sound. A press on the toggle
// itself is left to the toggle, or it would start and then stop the track.
function onGesture(e) {
  if (e.target?.closest?.("[data-music-toggle]")) return;
  if (state.on && state.status !== "playing") start();
}
function arm() {
  if (armed) return;
  armed = true;
  window.addEventListener("click", onGesture, true);
  window.addEventListener("keydown", onGesture, true);
}
function disarm() {
  armed = false;
  window.removeEventListener("click", onGesture, true);
  window.removeEventListener("keydown", onGesture, true);
}

function onVisibility() {
  if (document.hidden) {
    if (state.status === "playing") stop();
  } else if (state.on && audio) start();
}

export function init() {
  document.addEventListener("visibilitychange", onVisibility);
  if (state.on) arm();
}

// Tests only: forget everything.
export function _reset() {
  disarm();
  document.removeEventListener("visibilitychange", onVisibility);
  clearTimeout(stopTimer);
  audio = gain = ctx = null;
  state = { on: read(), status: "idle" };
  listeners.clear();
}
