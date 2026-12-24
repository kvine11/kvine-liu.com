import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as music from "../src/lib/music";
import MusicToggle from "../src/components/MusicToggle";

// Fakes for the two browser audio APIs jsdom lacks.
let created;
let playResult;
class FakeAudio {
  constructor() {
    created.push(this);
    this.paused = true;
    this.handlers = {};
  }
  addEventListener(type, fn) {
    this.handlers[type] = fn;
  }
  play() {
    this.plays = (this.plays ?? 0) + 1;
    const r = playResult();
    return r.then(() => void (this.paused = false));
  }
  pause() {
    this.paused = true;
  }
}
class FakeContext {
  currentTime = 0;
  destination = {};
  resume = () => Promise.resolve();
  createGain() {
    const param = { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime: vi.fn((v) => (param.target = v)) };
    return { gain: param, connect: (d) => d };
  }
  createMediaElementSource() {
    return { connect: (g) => g };
  }
}

const BLOCKED = Object.assign(new Error("no"), { name: "NotAllowedError" });
const flush = () => act(() => Promise.resolve().then(() => Promise.resolve()));

beforeEach(() => {
  created = [];
  playResult = () => Promise.resolve();
  vi.stubGlobal("Audio", FakeAudio);
  window.AudioContext = FakeContext;
  localStorage.clear();
  localStorage.setItem("music-v2", "off"); // most tests start from a visitor who turned it off
  music._reset();
});
afterEach(() => {
  cleanup();
  music._reset();
  vi.unstubAllGlobals();
});

describe("music", () => {
  it("is on by default and starts as the page loads where the browser allows it", async () => {
    localStorage.clear();
    music._reset();
    music.init();
    await flush();
    expect(created).toHaveLength(1);
    expect(music.getSnapshot()).toMatchObject({ on: true, status: "playing" });
  });

  it("a start refused at load waits for the first mouse press", async () => {
    playResult = () => Promise.reject(BLOCKED);
    localStorage.clear();
    music._reset();
    music.init();
    await flush();
    expect(music.getSnapshot()).toMatchObject({ on: true, status: "blocked" });
    playResult = () => Promise.resolve();
    fireEvent.pointerDown(document.body);
    await flush();
    expect(created).toHaveLength(1);
    expect(music.getSnapshot().status).toBe("playing");
  });

  it("forgets an off saved back when the default was off", () => {
    localStorage.clear();
    localStorage.setItem("music", "off");
    music._reset();
    expect(music.getSnapshot().on).toBe(true);
  });

  it("stays silent and creates nothing once turned off", () => {
    music.init();
    expect(music.getSnapshot()).toMatchObject({ on: false, status: "idle" });
    fireEvent.click(document.body);
    expect(created).toHaveLength(0);
  });

  it("toggle starts the track once and remembers it", async () => {
    music.toggle();
    await flush();
    expect(created).toHaveLength(1);
    expect(created[0].src).toBe(music.TRACK);
    expect(created[0].loop).toBe(true);
    expect(music.getSnapshot()).toMatchObject({ on: true, status: "playing" });
    expect(localStorage.getItem("music-v2")).toBe("on");
    music.toggle();
    await flush();
    expect(localStorage.getItem("music-v2")).toBe("off");
    music.toggle();
    await flush();
    expect(created).toHaveLength(1);
  });

  it("a first click on the toggle itself doesn't start and stop the track", async () => {
    playResult = () => Promise.reject(BLOCKED);
    localStorage.setItem("music-v2", "on");
    music._reset();
    music.init();
    await flush();
    render(<MusicToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Music" }));
    await flush();
    // The click is the toggle's: it turns the remembered "on" off and plays nothing more.
    expect(created[0].plays).toBe(1);
    expect(music.getSnapshot().on).toBe(false);
  });

  it("a blocked start waits for a gesture; a failure turns it off and keeps the setting", async () => {
    playResult = () => Promise.reject(BLOCKED);
    localStorage.setItem("music-v2", "on");
    music._reset();
    music.init();
    fireEvent.keyDown(window, { key: "a" });
    await flush();
    expect(music.getSnapshot()).toMatchObject({ on: true, status: "blocked" });

    playResult = () => Promise.reject(new Error("network"));
    fireEvent.click(document.body);
    await flush();
    expect(music.getSnapshot()).toMatchObject({ on: false, status: "error" });
    expect(localStorage.getItem("music-v2")).toBe("on");
  });

  it("a load error turns it off", async () => {
    music.toggle();
    await flush();
    act(() => created[0].handlers.error());
    expect(music.getSnapshot()).toMatchObject({ on: false, status: "error" });
  });

  it("pauses when the tab hides and resumes when it shows", async () => {
    vi.useFakeTimers();
    music.init();
    music.toggle();
    await flush();
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    act(() => vi.advanceTimersByTime(1000));
    expect(created[0].paused).toBe(true);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    await flush();
    expect(created[0].paused).toBe(false);
    vi.useRealTimers();
  });
});

describe("MusicToggle", () => {
  it("shows whether music is on", async () => {
    render(<MusicToggle />);
    const button = screen.getByRole("button", { name: "Music" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    await flush();
    expect(button).toHaveAttribute("aria-pressed", "true");
  });
});
