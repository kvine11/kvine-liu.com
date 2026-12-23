// The scout from the 3D world, as a small mark: dark hair, the forest-green
// cloak with its parchment collar, and Kevin's own "K" badge on the chest
// (capeEmblem in src/world/textures.js). It's the way home in both views.
// Our own character: nothing from the show.
const INK = "#2e2621";
const CLOAK = "#35532f";
const PARCHMENT = "#e6d5b0";

export default function ScoutMark({ className = "h-7 w-7" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M4.5 31.5c0-7.4 5.1-11.6 11.5-11.6s11.5 4.2 11.5 11.6z" fill={CLOAK} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M12.3 20.6l3.7 3.4 3.7-3.4" fill="none" stroke={PARCHMENT} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13.2" y="24.8" width="5.6" height="5.6" rx="0.6" fill="none" stroke={PARCHMENT} strokeWidth="0.9" />
      <text x="16" y="28.9" textAnchor="middle" fontFamily="Georgia, serif" fontSize="4.8" fontWeight="700" fill={PARCHMENT}>
        K
      </text>
      <circle cx="16" cy="12.6" r="6.3" fill="#f1cfae" stroke={INK} strokeWidth="1.2" />
      <path d="M9.7 12.3c0-4.3 2.8-6.8 6.3-6.8s6.3 2.5 6.3 6.8c-1.7-1.9-3.7-2.7-6.3-2.7s-4.6.8-6.3 2.7z" fill="#3a2a22" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <circle cx="13.8" cy="13.6" r="0.8" fill={INK} />
      <circle cx="18.2" cy="13.6" r="0.8" fill={INK} />
    </svg>
  );
}
