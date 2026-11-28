/** An unfilled slot — held open, deliberately quiet. */
export default function PlaceholderEntry({ number }) {
  return (
    <div className="grid grid-cols-1 items-baseline gap-4 py-8 md:grid-cols-[44px_minmax(0,1fr)] md:gap-12">
      <span className="font-mono text-xs text-label tabular-nums">
        {number}
      </span>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[26px] text-label">Coming soon</span>
        <span className="font-mono text-xs text-label">In progress</span>
      </div>
    </div>
  );
}
