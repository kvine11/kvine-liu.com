import { VARIANTS } from "./index";

const LABELS = {
  current: "Current",
  refined: "Refined",
  telemetry: "Telemetry",
  drafting: "Drafting",
};

/** Dev-only bar for flipping between directions. Never ships. */
export default function VariantSwitcher({ current }) {
  return (
    <nav
      aria-label="Design variants"
      className="fixed bottom-4 left-4 z-50 flex gap-1 rounded-md border border-ink/16 bg-bg/90 p-1 font-mono text-xs backdrop-blur-sm"
    >
      {["current", ...VARIANTS].map((key) => (
        <a
          key={key}
          href={key === "current" ? "/" : `/?v=${key}`}
          aria-current={key === current ? "page" : undefined}
          className={`rounded-sm px-2 py-1 transition-colors duration-150 ease-out ${
            key === current ? "bg-ink/10 text-ink" : "text-nav hover:text-ink"
          }`}
        >
          {LABELS[key]}
        </a>
      ))}
    </nav>
  );
}
