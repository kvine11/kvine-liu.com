import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Card from "../src/world/Card";
import { bands, profile } from "../src/data/site";
import { slugify } from "../src/lib/slug";

const entry = bands[1].entries.find((e) => e.title);

afterEach(cleanup);

describe("Card", () => {
  it("shows an entry as a labelled dialog with the close button focused", () => {
    render(<Card id={slugify(entry.title)} onClose={() => {}} />);
    const dialog = screen.getByRole("dialog", { name: entry.title, hidden: true });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close", hidden: true })).toHaveFocus();
  });

  it("shows the board as About Kevin, with the contact links", () => {
    render(<Card id="board" onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: "About Kevin", hidden: true })).toHaveTextContent(profile.name);
    expect(screen.getByText(profile.now.join(" · "))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "GitHub", hidden: true })).toHaveAttribute("rel", "noreferrer");
  });

  it("closes on ✕ and on Escape", () => {
    const onClose = vi.fn();
    render(<Card id="board" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Close", hidden: true }));
    fireEvent.keyDown(screen.getByRole("dialog", { hidden: true }), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("closes on a tap outside the card, not on one inside", () => {
    const onClose = vi.fn();
    render(<Card id={slugify(entry.title)} onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { hidden: true });
    dialog.getBoundingClientRect = () => ({ left: 0, right: 400, top: 100, bottom: 800 });
    fireEvent.click(dialog, { clientX: 50, clientY: 300 });
    fireEvent.click(screen.getByRole("heading", { level: 3, hidden: true }), { clientX: 50, clientY: 20 });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog, { clientX: 50, clientY: 20 });
    expect(onClose).toHaveBeenCalledOnce();
  });
});

// The world opens with the board card, so it must not lock the page behind it.
describe("Card modality", () => {
  it("locks the page for an entry, not for the board", () => {
    const showModal = vi.fn();
    HTMLDialogElement.prototype.showModal = showModal;
    try {
      render(<Card id="board" onClose={() => {}} />);
      expect(showModal).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog", { name: "About Kevin" })).toHaveAttribute("open");
      cleanup();
      render(<Card id={slugify(entry.title)} onClose={() => {}} />);
      expect(showModal).toHaveBeenCalledOnce();
    } finally {
      delete HTMLDialogElement.prototype.showModal;
    }
  });
});
