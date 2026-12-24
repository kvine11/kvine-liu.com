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
// `moments`: a title, an optional caption (which makes it a section of the
// entry's story), an optional `embed` (the address of a public slide deck's
// embed view), optional photos. A photo's `src` is a key: `npm run photos`
// turns the original into /assets/orgs/<key>-800.webp and -1600.webp and
// records its size. It can have its own `caption`, and with `clip: true` it's
// the poster of a silent recording at /assets/orgs/<key>.mp4.
//
// `model` ("graph" or "board") shows an entry's four moments as a mini model
// of the project instead (Showcase): the first is its overview, so the entry
// has no `description`.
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
        tags: ["Python", "Django", "Supabase"],
        model: "graph",
        // The real app, running on an invented student's data.
        moments: [
          {
            title: "Project overview",
            caption:
              "A UCLA degree audit (DARS) tells you which requirements you have left. BruinPlan helps transform your DARS into a readable 4-year plan and lets students plan it out quarter by quarter.",
            photos: [
              {
                src: "bruinplan/reupload",
                alt: "BruinPlan's upload dialog on the profile page, with a degree audit PDF selected",
                caption: "Uploading an audit (sample data)",
              },
            ],
          },
          {
            title: "Graph view",
            caption:
              "We draw a major's requirements as a graph, in prerequisite order. Each course is done, in progress, open to take, or blocked. Picking one lights up everything that has to come before it.",
            photos: [
              {
                src: "bruinplan/progress",
                clip: true,
                alt: "Screen recording: clicking COM SCI 118 and then COM SCI 180 in BruinPlan's requirement graph highlights each course's chain of prerequisites",
                caption: "Tracing what a course depends on (sample data)",
              },
            ],
          },
          {
            title: "Course planning",
            caption:
              "Courses drag into a grid of years and quarters, and the unit totals keep up. If a course lands before its prerequisite, the app names the one that's missing.",
            photos: [
              {
                src: "bruinplan/plan",
                clip: true,
                alt: "Screen recording: dropping COM SCI 32 into the same quarter as COM SCI 31 brings up a prerequisite warning, and dropping it a quarter later works",
                caption: "Taking a course too early, then a quarter later (sample data)",
              },
            ],
          },
          {
            title: "Sharing a plan",
            caption:
              "A published plan gets a public page that anyone can open, and students who log in can star it or copy it into their own plans. The page shows a saved copy, so the author can keep editing without changing what others see. Once the two differ, the editor says the published version is out of date.",
            photos: [
              {
                src: "bruinplan/share",
                clip: true,
                alt: "Screen recording: starring a published plan in BruinPlan, then cloning it, which opens an editable copy",
                caption: "Starring a plan, then cloning it (sample data)",
              },
            ],
          },
        ],
      },
      {
        title: "Job Agent",
        year: "2026 — Present",
        tags: ["Python", "Chrome MCP", "Grounded Generation"],
        model: "board",
        // The real dashboard and ranker, running on invented postings.
        moments: [
          {
            title: "Project overview",
            caption:
              "An automated web scraper that finds new job postings via community GitHub repositories, LinkedIn, Handshake, Jobright and YC batches. Job Agent then scores these postings, generates tailored resumes, and fills out applications for me to submit.",
            photos: [
              {
                src: "job-agent/tailored",
                alt: "A posting on Job Agent's board, scored 80, with links to its tailored resume bullets and cover letter",
                caption: "A scored posting with its tailored materials (sample postings)",
              },
            ],
          },
          {
            title: "Daily run",
            caption:
              "It reads full job descriptions from five hiring systems: Greenhouse, Lever, Ashby, Workday and SmartRecruiters. Postings that need three or more years of experience are dropped, and ones that vanish from the lists are marked closed.",
            photos: [
              {
                src: "job-agent/board",
                alt: "Job Agent's dashboard: internship cards in columns from Found to Applied, each with a fit score",
                caption: "The board after a run (sample postings)",
              },
            ],
          },
          {
            title: "Scoring",
            caption:
              "A script scores every posting from 0 to 100 on role, skills, location and whether my graduation year is eligible. Every card keeps its reason, including the skills I'm missing.",
            photos: [
              {
                src: "job-agent/score",
                clip: true,
                alt: "Screen recording: opening two cards on Job Agent's board to read why they scored 80 and 69, then hiding everything under 80",
                caption: "Reading the reasons, then raising the minimum score (sample postings)",
              },
            ],
          },
          {
            title: "Moving postings",
            caption:
              "Job Agent never submits applications itself. A card I move by hand stays where I put it, and the board syncs with my Notion tracker.",
            photos: [
              {
                src: "job-agent/move",
                clip: true,
                alt: "Screen recording: ticking two internships into Job Agent's prep queue, then dragging another card to Ready to submit",
                caption: "Queueing two roles, then moving a card myself (sample postings)",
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
        description: "UCLA's largest student-run business organization",
        tags: ["Claude Code", "Internal Improvements"],
        href: "https://uclaubs.com/",
      },
      {
        title: "Delta Sigma Pi",
        meta: "Xi Omicron chapter",
        description: "UCLA's premier co-ed business fraternity",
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
          "UCLA's premier ESG consulting organization",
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
          {
            title: "In-N-Out",
            photos: [
              {
                src: "grc/in-n-out",
                alt: "Seven GRC members squeezed into a selfie around a small table with trays of food",
              },
            ],
          },
          {
            title: "Smile Hotdog",
            photos: [
              {
                src: "grc/smile-hotdog",
                alt: "Three GRC members taking a night selfie with a paper boat of corn dogs, two of them sticking their tongues out",
              },
            ],
          },
        ],
      },
      {
        title: "UCLA DevX",
        description:
          "UCLA's premier product development club",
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
