// All the page copy lives here so the components stay about layout.
// Editing the site is editing this file.

export const profile = {
  greeting: "Hi, I'm",
  name: "Kevin Liu",
  location: "Los Angeles · UCLA",
  bio: "I study CS and Engineering at UCLA, and I'm currently exploring AI, machine learning and robotics.",
  // The "Now" line, by entry title.
  now: ["BruinPlan", "ProbatAI"],
};

// Three rings, outer to centre (one ring per band in the world, one section
// in the list). Add an entry to any `entries` array and it
// renders; numbering comes from position. An entry with no `title` is an
// open slot.
//
// `year` sits at the right of the title row. `meta` is the context line under
// the title (org · role). `description` is optional (ProbatAI has none yet);
// a blank line in it starts a new paragraph.
//
// Links: `href` makes the title the link (one destination); `links` gives
// each destination its own labelled row. Neither is fine.
//
// `moments` (orgs and BruinPlan): a title, an optional caption, an optional `embed` (the
// address of a public slide deck's embed view), optional photos. A photo's
// `src` is a key: `npm run photos` turns the original into
// /assets/orgs/<key>-800.webp and -1600.webp and records its size.
export const bands = [
  {
    id: "experience",
    name: "Experience",
    entries: [
      {
        title: "ProbatAI",
        year: "Winter 2027",
        meta: "Incoming",
        href: "https://probat.ai/",
      },
      {
        title: "Rove Miles",
        year: "2025",
        meta: "Rove Miles (YC24) · Harvard Ventures Tech",
        description:
          "GDS and NDC airline distribution research for a rewards redemption optimizer",
        tags: ["Python", "SQLite", "HTML"],
      },
      {
        title: "FRC Programming",
        year: "2024 — 2026",
        meta: "Team 2714 BBQ · Programming Captain",
        description: "Autonomous robot code across three competition seasons",
        tags: ["WPILib", "AdvantageKit", "Limelight"],
        links: [
          {
            year: "2026",
            label: "Rebuilt",
            href: "https://github.com/FRC2714/BBQ-Rebuilt-2026",
          },
          {
            year: "2025",
            label: "Reefscape",
            href: "https://github.com/FRC2714/Reefscape-2025",
          },
          {
            year: "2024",
            label: "Crescendo",
            href: "https://github.com/FRC2714/Crescendo-2024",
          },
        ],
      },
    ],
  },
  {
    id: "projects",
    name: "Projects",
    entries: [
      {
        title: "BruinPlan",
        year: "2026 — Present",
        meta: "UCLA DevX · Lead Developer",
        description:
          "I lead a team of 7 developers building a course planner for UCLA students. It reads a student's degree audit (DARS), works out which requirements are still open, and covers 150 majors and more than 4,000 courses.\n\nSome of the features I built myself: replacing an old audit with a new one, and publishing a plan as a read-only page that other students can star and copy into their own plans.",
        tags: ["Python", "Django", "Supabase"],
        // Real screens of the app, running on an invented student's data.
        moments: [
          {
            title: "Sharing a plan",
            caption: "A published plan's page: anyone can view it, and students can star it or clone it (sample data)",
            photos: [
              {
                src: "bruinplan/share",
                alt: "A published Computer Science plan in BruinPlan, with Starred and Clone buttons above its Year 1 schedule",
              },
            ],
          },
          {
            title: "Publishing",
            photos: [
              {
                src: "bruinplan/publish",
                alt: "BruinPlan's publish dialog open over the plan editor",
              },
            ],
          },
          {
            title: "Replacing a degree audit",
            photos: [
              {
                src: "bruinplan/reupload",
                alt: "BruinPlan's upload dialog on the profile page, with a degree audit PDF selected",
              },
            ],
          },
        ],
      },
      {
        title: "Job Agent",
        year: "2026 — Present",
        description:
          "An internship search that runs itself every day on my Mac. It collects new postings, pulls the full job descriptions from five applicant tracking systems, scores each one against my resume, and has Claude read and re-score the top 20.\n\nFor the best matches it drafts resume bullets and a cover letter using only facts from my resume, and tracks each one in Notion. The agent runs with a fixed list of allowed tools and treats job posts as data, never as instructions. It doesn't submit anything; I do that myself.",
        tags: ["Python", "Chrome MCP", "Grounded Generation"],
        // The real dashboard and ranker, running on invented postings.
        moments: [
          {
            title: "The daily board",
            caption: "Every posting moves from found to applied, with its score (sample postings)",
            photos: [
              {
                src: "job-agent/board",
                alt: "Job Agent's dashboard: internship cards in columns from Found to Applied, each with a fit score",
              },
            ],
          },
          {
            title: "Why it scored that way",
            photos: [
              {
                src: "job-agent/why",
                alt: "A Job Agent card opened to show the reasons for its score of 80 and the one skill it's missing",
              },
            ],
          },
          {
            title: "Prep queue",
            photos: [
              {
                src: "job-agent/prep",
                alt: "Two internships ticked and waiting in Job Agent's prep queue",
              },
            ],
          },
        ],
        href: "https://github.com/kvine11/job-agent",
      },
      {
        title: "ARIA",
        year: "2026 — Present",
        meta: "UCLA · ENGR 1ML",
        description:
          "Recreating results from Ask Your Advisor: Learning When to Consult Stronger Models in Agentic Systems",
        tags: ["Ollama", "Qwen2.5-Coder", "Monte Carlo RL"],
        href: "https://github.com/kvine11/aria",
      },
    ],
  },
  {
    id: "orgs",
    name: "Organizations",
    entries: [
      {
        title: "Undergraduate Business Society",
        meta: "Technology Committee",
        description: "Student-run business organization at UCLA",
        tags: ["Claude Code", "Internal Improvements"],
        href: "https://uclaubs.com/",
      },
      {
        title: "Delta Sigma Pi",
        meta: "Xi Omicron chapter",
        description: "Co-ed business fraternity at UCLA",
        href: "https://www.ucladsp.com/",
        moments: [
          {
            title: "Banquet",
            photos: [
              {
                src: "dsp/banquet",
                alt: "Delta Sigma Pi members in formal wear on a curved staircase at banquet",
              },
            ],
          },
          {
            title: "Ami Social",
            photos: [
              {
                src: "dsp/ami-social",
                alt: "Delta Sigma Pi members making the fraternity hand sign under string lights at night",
              },
            ],
          },
          {
            title: "Santa Monica",
            photos: [
              {
                src: "dsp/santa-monica",
                alt: "Eight Delta Sigma Pi brothers arm in arm on the beach at Santa Monica",
              },
            ],
          },
        ],
      },
      {
        title: "Global Research & Consulting",
        description:
          "ESG consulting club at UCLA, advising nonprofits, governments and socially conscious organizations",
        tags: ["Revenue Modeling", "Excel", "Market Research"],
        href: "https://www.grcucla.com/",
        moments: [
          {
            title: "Beli Case Competition",
            caption:
              "Our team's growth strategy for Beli, a restaurant-ranking app: discounts and status tiers for users, and a partnership with Too Good To Go to cut food waste",
            embed:
              "https://docs.google.com/presentation/d/1iBQ5GIKsN-jcK9GFlN-J8tcL1ESmiloeIXFjm0rPgRg/embed",
          },
        ],
      },
      {
        title: "UCLA DevX",
        description:
          "UCLA's product development organization, where I build BruinPlan",
        tags: [
          "Website Development",
          "Version Control",
          "CI/CD",
          "Cross-team Collaboration",
        ],
        href: "https://ucladevx.com/",
      },
    ],
  },
];

export const contactLinks = [
  { label: "kvine.2714@gmail.com", href: "mailto:kvine.2714@gmail.com" },
  { label: "GitHub", href: "https://github.com/kvine11" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/kvine-liu/" },
];

export const navLinks = [
  { label: "Experience", href: "#experience" },
  { label: "Projects", href: "#projects" },
  { label: "Organizations", href: "#orgs" },
  { label: "Contact", href: "#contact" },
];
