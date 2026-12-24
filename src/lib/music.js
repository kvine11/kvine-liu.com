// The site's one background track, shared by both views (design: 3d-improvements §7).
// On by default, quietly; turning it off is remembered. It tries to start as
// the page loads; most browsers only allow sound after a gesture, so where that
// is refused it starts at the visitor's first press, tap or key.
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
  audio.preload = "auto"; // buffer now, so a blocked start plays the moment it's allowed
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
    const playing = audio.play();
    // Not awaited: without a gesture resume() can stay pending forever, while
    // play() rejects at once, and that rejection is what arms the gesture wait.
    ctx?.resume();
    await playing;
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

// A blocked start retries at the first press. A mouse press counts at once;
// a touch only counts when it ends, so touchend and click cover phones (a touch
// pointerdown just fails and keeps waiting). A press on the toggle itself is
// left to the toggle, or it would start and then stop the track.
function onGesture(e) {
  if (e.target?.closest?.("[data-music-toggle]")) return;
  if (state.on && state.status !== "playing") start();
}
const GESTURES = ["pointerdown", "touchend", "click", "keydown"];
function arm() {
  if (armed) return;
  armed = true;
  GESTURES.forEach((type) => window.addEventListener(type, onGesture, true));
}
function disarm() {
  armed = false;
  GESTURES.forEach((type) => window.removeEventListener(type, onGesture, true));
}

function onVisibility() {
  if (document.hidden) {
    if (state.status === "playing") stop();
  } else if (state.on && audio) start();
}

export function init() {
  document.addEventListener("visibilitychange", onVisibility);
  if (state.on) {
    arm();
    start();
  }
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
