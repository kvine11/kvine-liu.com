// Our own crests, one per ring (-1 is the start): a gate for Experience, a
// star for Projects, three linked rings for Organizations. The world's signs,
// its sidebar and the list's headings share them, so a mark always means the
// same wall. Drawn in a 24-unit box inside the shield.
const MARKS = {
  [-1]: (
    <text
      x="12"
      y="16.5"
      textAnchor="middle"
      fontSize="11"
      fontFamily="Georgia, serif"
      fontWeight="600"
      fill="currentColor"
    >
      K
    </text>
  ),
  0: (
    <path
      d="M8 18V9l1.5-1.5V6h1.5v1.5h2V6h1.5v1.5L16 9v9zm3-4v4h2v-4z"
      fill="currentColor"
    />
  ),
  1: (
    <path
      d="M12 5l1.6 5.4L19 12l-5.4 1.6L12 19l-1.6-5.4L5 12l5.4-1.6z"
      fill="currentColor"
    />
  ),
  2: (
    <g fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="9.5" cy="10.5" r="3" />
      <circle cx="14.5" cy="10.5" r="3" />
      <circle cx="12" cy="14.5" r="3" />
    </g>
  ),
};

export default function Crest({ ring, className = "h-6 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 26"
      className={`flex-none text-bg ${className}`}
      aria-hidden="true"
    >
      <path
        d="M2 2h20v11c0 6-5 10-10 12C7 23 2 19 2 13z"
        className="fill-accent"
      />
      {MARKS[ring]}
    </svg>
  );
}
