// What each landmark is about: its colour, and the lettering on the set piece
// that stands on its terrace (modelled as "kit-<slug>" in
// scripts/world-models.py, whose boards these panels sit on). Facts come from
// site.js, the projects' READMEs and the organizations' own sites. All of it
// is our own drawing: no logos or crests. An entry with no theme still gets
// its building.
//
// A panel is `at` (the board's centre, on its face), `size` in metres, and
// `lines`: the first is the title; "[x] " and "[ ] " draw checkboxes,
// and "[-] " carries a checkbox line on.
import { bands } from "../data/site";

// The boards are the only place an entry's skills (its tags) are shown. On a
// checklist a long one takes two lines, since the longest sets the size of all.
const skills = (title, mark = "") => [
  "Skills",
  ...bands
    .flatMap((band) => band.entries)
    .find((entry) => entry.title === title)
    .tags.flatMap((tag) => (mark && tag.length > 20 ? (mark + tag).replace(/ (?=\S+$)/, "\n[-] ").split("\n") : mark + tag)),
];
const PAPER = { bg: "#e9d8b4", ink: "#3a2f29" };
const SLATE = { bg: "#3b3d3a", ink: "#f0dfb4" };

export const THEMES = {
  probatai: {
    color: "#8c7a55",
    panels: [{ at: [3.3, 3.75, -3.93], size: [2.3, 1.1], lines: ["Under construction", "Winter 2027"], bg: "#cdbb96", ink: "#3a2f29" }],
  },
  "rove-miles": {
    color: "#4f8f92",
    panels: [{ at: [3.4, 2.7, -4.18], size: [2.7, 2], lines: skills("Rove Miles"), ...SLATE }],
  },
  "frc-programming": {
    color: "#a8382c",
    panels: [
      { at: [-3.95, 2.3, -3.98], size: [1.9, 1.9], lines: skills("FRC Programming"), ...SLATE },
      { at: [-0.9, 0.73, -3.33], size: [2.9, 0.56], lines: ["2714"], bg: "#a8382c", ink: "#f6eedb" },
      { at: [-3.0, 6.05, -4.5], size: [2.1, 1.35], lines: ["Crescendo", "2024"], bg: "#c79a45", ink: "#3a2f29", hangs: true },
      { at: [0, 6.0, -4.46], size: [2.1, 1.35], lines: ["Reefscape", "2025"], bg: "#4f8f92", ink: "#f6eedb", hangs: true },
      { at: [3.0, 6.05, -4.4], size: [2.1, 1.35], lines: ["Rebuilt", "2026"], bg: "#a8382c", ink: "#f6eedb", hangs: true },
    ],
  },
  bruinplan: {
    color: "#54768c",
    panels: [
      { at: [-1, 3.3, -5.12], size: [4, 4.4], lines: skills("BruinPlan", "[x] "), bg: "#f0e2c0", ink: "#3a2f29" },
    ],
  },
  "job-agent": {
    color: "#a5654c",
    panels: [{ at: [-2.3, 5.3, -5.08], size: [4.3, 1.8], lines: skills("Job Agent"), ...PAPER }],
  },
  aria: {
    color: "#8f6f38",
    panels: [
      { at: [-3.2, 5.7, -5.02], size: [2.4, 0.5], lines: ["Silent  or  consult"], bg: "#524035", ink: "#ffd98a" },
      { at: [-3.2, 1.88, -5.02], size: [2.4, 2.2], lines: skills("ARIA"), ...PAPER },
    ],
  },
  "undergraduate-business-society": {
    color: "#2f4a5e",
    panels: [
      { at: [-1.9, 6.4, -5.18], size: [4.6, 0.7], lines: ["Undergraduate Business Society"], bg: "#2f4a5e", ink: "#ecc873" },
      { at: [-1.9, 5.25, -5.18], size: [4.6, 1.6], lines: skills("Undergraduate Business Society"), ...PAPER },
    ],
  },
  "delta-sigma-pi": {
    color: "#6d4a52",
    panels: [
      { at: [0, 5.2, -4.53], size: [7.2, 0.8], lines: ["Delta Sigma Pi"], bg: "#e6dcc6", ink: "#5a3a42" },
      { at: [0, 6.35, -4.37], size: [2.6, 0.8], lines: ["ΔΣΠ"], bg: "#6d4a52", ink: "#ecd9a6", font: "Georgia, serif" },
    ],
  },
  "global-research-and-consulting": {
    color: "#4f8f92",
    panels: [
      { at: [-3.95, 3.8, -4.18], size: [2.7, 0.7], lines: ["GRC"], bg: "#2f5f62", ink: "#f0e8d2" },
      { at: [-3.95, 2.35, -4.18], size: [2.7, 2.2], lines: skills("Global Research & Consulting"), bg: "#e9d8b4", ink: "#2f5f62" },
    ],
  },
  "ucla-devx": {
    color: "#3f647e",
    panels: [
      { at: [-3.4, 4.2, -4.28], size: [3.7, 0.7], lines: ["DevX"], bg: "#3f647e", ink: "#f0e8d2" },
      { at: [-3.4, 2.5, -4.28], size: [3.7, 2.6], lines: skills("UCLA DevX", "[x] "), bg: "#fff3d6", ink: "#1b2630" },
    ],
  },
};
