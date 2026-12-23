// Fixture bands for the list's components, so tests pin rules rather than
// today's copy: numbering by position, open slots, tags, a missing year.
export const bands = [
  {
    id: "experience",
    name: "Experience",
    entries: [{ title: "Job", year: "2025" }],
  },
  {
    id: "projects",
    name: "Projects",
    entries: [
      { title: "First", year: "2026", description: "a", tags: ["X", "Y"] },
      { title: "Second", year: "2025", description: "b", tags: [] },
      {},
    ],
  },
  {
    id: "orgs",
    name: "Organizations",
    now: false,
    entries: [{ title: "Club", description: "c" }],
  },
];
