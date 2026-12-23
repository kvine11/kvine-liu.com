/** The small mono label above the hero name, with a short leading rule. */
export default function Eyebrow({ children, className = "" }) {
  return (
    <div
      className={`flex items-center gap-3 font-label text-sm text-label ${className}`}
    >
      <span className="block h-px w-7 bg-ink/25" />
      <span>{children}</span>
    </div>
  );
}
