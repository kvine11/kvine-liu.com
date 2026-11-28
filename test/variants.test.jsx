import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { pickVariant } from "../src/variants";
import { parseYears } from "../src/variants/years";
import { nowTitles } from "../src/variants/refined/App";
import Timeline from "../src/variants/telemetry/Timeline";
import Index from "../src/variants/drafting/Index";

afterEach(cleanup);

const bands = [
  {
    id: "work",
    name: "Projects",
    entries: [
      {
        title: "Agent",
        year: "2026 — Present",
        description: "a",
        tags: ["Python"],
      },
      {},
      { title: "Robot", year: "2024 — 2026", description: "b", tags: [] },
    ],
  },
  {
    id: "research",
    name: "Research",
    entries: [{ title: "Battery", year: "2024", description: "c", tags: [] }],
  },
];

describe("pickVariant", () => {
  it("returns a known variant key", () => {
    expect(pickVariant("?v=refined")).toBe("refined");
    expect(pickVariant("?v=telemetry")).toBe("telemetry");
    expect(pickVariant("?v=drafting")).toBe("drafting");
  });

  it("falls back to the current site for anything else", () => {
    expect(pickVariant("?v=nope")).toBe("current");
    expect(pickVariant("")).toBe("current");
  });
});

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

describe("refined", () => {
  it("lists only ongoing entries as Now", () => {
    expect(nowTitles(bands)).toEqual(["Agent"]);
  });
});

describe("telemetry timeline", () => {
  it("gives every titled entry a row linking to its position-numbered anchor", () => {
    render(<Timeline bands={bands} current={2026} />);
    const timeline = within(
      screen.getByRole("figure", { name: "Project timeline" })
    );
    expect(timeline.getByRole("link", { name: /Agent/ })).toHaveAttribute(
      "href",
      "#work-01"
    );
    expect(timeline.getByRole("link", { name: /Robot/ })).toHaveAttribute(
      "href",
      "#work-03"
    );
    expect(timeline.getByRole("link", { name: /Battery/ })).toHaveAttribute(
      "href",
      "#research-01"
    );
    expect(timeline.getAllByRole("link")).toHaveLength(3);
  });
});

describe("drafting index", () => {
  it("lists every titled entry with its description in a disclosure", () => {
    const { container } = render(<Index band={bands[0]} />);
    expect(container.querySelectorAll("details")).toHaveLength(2);
    expect(screen.getByText("Agent")).toBeInTheDocument();
    expect(screen.getByText("a")).toBeInTheDocument();
    expect(screen.getByText("03")).toBeInTheDocument();
  });

  it("links a single-destination entry by its URL", () => {
    render(
      <Index
        band={{
          id: "w",
          name: "P",
          entries: [
            {
              title: "T",
              year: "2025",
              description: "d",
              tags: [],
              href: "https://example.com/x",
            },
          ],
        }}
      />
    );
    expect(
      screen.getByRole("link", { name: /example\.com\/x/ })
    ).toHaveAttribute("href", "https://example.com/x");
  });
});
