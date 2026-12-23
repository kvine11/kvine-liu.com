import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, cleanup, render, screen, within } from "@testing-library/react";

// A fixture manifest, so the photo test doesn't depend on which photos exist.
vi.mock("../src/data/photos.json", () => ({
  default: {
    "dsp/banquet": { width: 2048, height: 1536 },
    "dsp/banquet-2": { width: 1600, height: 2000 },
  },
}));

import ProjectEntry from "../src/components/ProjectEntry";

afterEach(cleanup);

describe("ProjectEntry", () => {
  it("makes the title the link when the entry has a single href", () => {
    render(
      <ProjectEntry
        number="02"
        title="YouthWell"
        year="2025"
        meta="Code4Hope Hackathon"
        description="A mental health platform for teens."
        tags={["React"]}
        href="https://example.com/youthwell"
      />
    );

    const heading = screen.getByRole("heading", { level: 3 });
    const link = within(heading).getByRole("link");
    expect(link.getAttribute("href")).toBe("https://example.com/youthwell");
    expect(link.getAttribute("target")).toBe("_blank");
    // One destination means no labelled rows restating the title.
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText("2025")).toBeTruthy();
  });

  it("gives each destination its own row and leaves the title plain when the entry has links", () => {
    render(
      <ProjectEntry
        number="01"
        title="FRC Programming"
        year="2024 – 2026"
        description="Autonomous robot code."
        tags={[]}
        links={[
          {
            year: "2026",
            label: "Rebuilt",
            href: "https://example.com/rebuilt",
          },
          {
            year: "2025",
            label: "Reefscape",
            href: "https://example.com/reefscape",
          },
        ]}
      />
    );

    const heading = screen.getByRole("heading", { level: 3 });
    expect(within(heading).queryByRole("link")).toBeNull();

    const rows = screen.getAllByRole("link");
    expect(rows.map((row) => row.getAttribute("href"))).toEqual([
      "https://example.com/rebuilt",
      "https://example.com/reefscape",
    ]);
    expect(rows[0].textContent).toContain("2026");
    expect(rows[0].textContent).toContain("Rebuilt");
  });

  it("renders each moment as a level-4 heading, with no image when it has no photos", () => {
    render(
      <ProjectEntry
        number="01"
        title="GRC"
        description="A club."
        moments={[
          { title: "Halloween Fundraiser" },
          { title: "Beli Case Competition" },
        ]}
      />
    );
    const moments = screen.getAllByRole("heading", { level: 4 });
    expect(moments.map((m) => m.textContent)).toEqual([
      "Halloween Fundraiser",
      "Beli Case Competition",
    ]);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows a moment's slide deck in a titled frame", () => {
    render(<ProjectEntry title="GRC" moments={[{ title: "Case", embed: "https://example.com/embed" }]} />);
    expect(screen.getByTitle("Case slides")).toHaveAttribute("src", "https://example.com/embed");
  });

  it("keeps skills out of sight, but in reach of screen readers", () => {
    render(<ProjectEntry title="ARIA" tags={["Ollama", "Monte Carlo RL"]} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("Skills: Ollama, Monte Carlo RL")).toBeInTheDocument();
  });

  it("renders no description paragraph when there is no description", () => {
    const { container } = render(
      <ProjectEntry
        number="01"
        title="ProbatAI"
        year="Winter 2027"
        meta="Incoming"
      />
    );
    // Only the meta line is a paragraph.
    expect(
      [...container.querySelectorAll("p")].map((p) => p.textContent)
    ).toEqual(["Incoming"]);
  });

  it("links each photo to its full-size file and serves both widths", () => {
    render(
      <ProjectEntry
        number="03"
        title="Delta Sigma Pi"
        moments={[
          {
            title: "Banquet",
            photos: [
              { src: "dsp/banquet", alt: "Members at banquet" },
              { src: "dsp/banquet-2", alt: "Members on the stairs" },
            ],
          },
        ]}
      />
    );
    for (const [key, alt, size] of [
      ["dsp/banquet", "Members at banquet", ["2048", "1536"]],
      ["dsp/banquet-2", "Members on the stairs", ["1600", "2000"]],
    ]) {
      const link = screen.getByRole("link", { name: new RegExp(alt) });
      expect(link).toHaveAttribute("href", `/assets/orgs/${key}-1600.webp`);
      const img = within(link).getByRole("img", { name: alt });
      expect(img).toHaveAttribute(
        "srcset",
        `/assets/orgs/${key}-800.webp 800w, /assets/orgs/${key}-1600.webp 1600w`
      );
      expect([img.getAttribute("width"), img.getAttribute("height")]).toEqual(
        size
      );
    }
  });

  it("shows a clip as a silent player that loads nothing until it's played", () => {
    render(
      <ProjectEntry
        title="BruinPlan"
        moments={[
          {
            title: "Sharing",
            caption: "I built this.",
            photos: [{ src: "bruinplan/share", clip: true, alt: "Cloning a plan", caption: "Sample data" }],
          },
        ]}
      />
    );
    const clip = screen.getByLabelText("Cloning a plan");
    expect(clip.tagName).toBe("VIDEO");
    expect(clip).toHaveAttribute("src", "/assets/orgs/bruinplan/share.mp4");
    expect(clip).toHaveAttribute("poster", "/assets/orgs/bruinplan/share-1600.webp");
    expect(clip).toHaveAttribute("preload", "none");
    expect(clip).toHaveAttribute("controls");
    expect(clip).not.toHaveAttribute("autoplay");
    expect(clip.muted).toBe(true);
    expect(screen.getByText("Sample data")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps a clip's arrow keys from the world, but lets Escape through", () => {
    const heard = [];
    const listen = (e) => heard.push(e.key);
    window.addEventListener("keydown", listen);
    render(
      <ProjectEntry
        title="BruinPlan"
        moments={[{ title: "Sharing", photos: [{ src: "bruinplan/share", clip: true, alt: "Clip" }] }]}
      />
    );
    fireEvent.keyDown(screen.getByLabelText("Clip"), { key: "ArrowRight" });
    fireEvent.keyDown(screen.getByLabelText("Clip"), { key: "Escape" });
    window.removeEventListener("keydown", listen);
    expect(heard).toEqual(["Escape"]);
  });

  it("still renders a photo whose key is missing from the manifest, without a size", () => {
    render(
      <ProjectEntry
        number="01"
        title="Club"
        moments={[
          { title: "Social", photos: [{ src: "x/unknown", alt: "A photo" }] },
        ]}
      />
    );
    const img = screen.getByRole("img", { name: "A photo" });
    expect(img).not.toHaveAttribute("width");
  });

  it("renders no number when given none, as in a world card", () => {
    const { container } = render(<ProjectEntry title="Solo" year="2026" />);
    expect(screen.getByRole("heading", { level: 3, name: "Solo" })).toBeTruthy();
    expect(container.textContent).not.toMatch(/\b0\d\b/);
  });
});
