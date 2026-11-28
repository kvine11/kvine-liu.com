import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { nowTitles, parseYears } from "../src/lib/years";

const bandsWith = (entries) => [{ id: "work", name: "Projects", entries }];

describe("parseYears", () => {
  it("reads a closed range", () => {
    expect(parseYears("2024 — 2026", 2026)).toEqual({
      start: 2024,
      end: 2026,
      ongoing: false,
    });
  });

  it("treats Present as ongoing through the current year", () => {
    expect(parseYears("2025 — Present", 2027)).toEqual({
      start: 2025,
      end: 2027,
      ongoing: true,
    });
  });

  it("reads a single year", () => {
    expect(parseYears("2025", 2026)).toEqual({
      start: 2025,
      end: 2025,
      ongoing: false,
    });
  });
});

describe("nowTitles", () => {
  it("keeps only ongoing, titled entries in page order", () => {
    const bands = [
      ...bandsWith([
        { title: "Agent", year: "2026 — Present" },
        { title: "Robot", year: "2024 — 2026" },
        {},
      ]),
      {
        id: "research",
        name: "Research",
        entries: [{ title: "Lab", year: "2025 — Present" }],
      },
    ];
    expect(nowTitles(bands)).toEqual(["Agent", "Lab"]);
  });
});

describe("Hero Now line", () => {
  afterEach(() => {
    cleanup();
    vi.resetModules();
    vi.doUnmock("../src/data/site");
  });

  const renderHeroWith = async (entries) => {
    vi.doMock("../src/data/site", () => ({
      profile: {
        greeting: "Hi, I'm",
        name: "Kevin Liu",
        location: "LA",
        bio: "bio",
      },
      bands: bandsWith(entries),
    }));
    const { default: Hero } = await import("../src/components/Hero");
    render(<Hero />);
  };

  it("names ongoing work", async () => {
    await renderHeroWith([{ title: "Agent", year: "2026 — Present" }]);
    expect(screen.getByText("Now")).toBeInTheDocument();
    expect(screen.getByText("Agent")).toBeInTheDocument();
  });

  it("is absent when nothing is ongoing", async () => {
    await renderHeroWith([{ title: "Robot", year: "2024 — 2026" }]);
    expect(screen.queryByText("Now")).toBeNull();
  });
});
