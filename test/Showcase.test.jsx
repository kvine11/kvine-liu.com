import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Showcase from "../src/components/Showcase";
import { bands } from "../src/data/site";

afterEach(cleanup);

const modelled = bands.flatMap((band) => band.entries).filter((entry) => entry.model);
const tab = (name) => screen.getByRole("tab", { name });

describe("Showcase", () => {
  it.each(modelled.map((entry) => [entry.title, entry]))("%s opens on its overview and shows the part you pick", (_, entry) => {
    render(<Showcase model={entry.model} parts={entry.moments} />);
    expect(screen.getAllByRole("tab")).toHaveLength(4); // both drawings hold four
    for (const part of entry.moments) {
      if (part !== entry.moments[0]) fireEvent.click(tab(part.title));
      expect(tab(part.title)).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("tabpanel")).toHaveTextContent(part.caption.slice(0, 40));
    }
  });

  it("moves with the arrow keys, wraps, and keeps them from the world", () => {
    const { moments, model } = modelled[0];
    const onWindow = vi.fn();
    window.addEventListener("keydown", onWindow);
    render(<Showcase model={model} parts={moments} />);
    fireEvent.keyDown(tab(moments[0].title), { key: "ArrowLeft" });
    expect(tab(moments[3].title)).toHaveFocus();
    fireEvent.keyDown(tab(moments[3].title), { key: "ArrowRight" });
    expect(tab(moments[0].title)).toHaveFocus();
    expect(onWindow).not.toHaveBeenCalled();
    fireEvent.keyDown(tab(moments[0].title), { key: "Escape" });
    expect(onWindow).toHaveBeenCalledOnce();
    window.removeEventListener("keydown", onWindow);
  });

  it("stops a playing clip when you pick another part", () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<Showcase model={modelled[0].model} parts={modelled[0].moments} />);
    fireEvent.click(tab(modelled[0].moments[1].title));
    expect(pause).toHaveBeenCalled();
    pause.mockRestore();
  });
});
