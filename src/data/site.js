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
          "A UCLA degree audit (DARS) tells you which requirements you have left. It doesn't tell you when you could take them. BruinPlan reads the audit, shows what's still open, and lets a student plan it out quarter by quarter.\n\nI lead the team of 7 building it. It covers 150 majors and more than 4,000 courses.",
        tags: ["Python", "Django", "Supabase"],
        // The real app, running on an invented student's data.
        moments: [
          {
            title: "Reading the audit",
            caption:
              "Everything starts from the audit PDF. The app pulls out the courses already taken, the requirements still open, GPA, units and major, so nobody has to type in their history.\n\nI built the part that replaces an old audit with a newer one. If something in the new file can't be read, like the GPA, the last good value stays instead of being wiped.",
            photos: [
              {
                src: "bruinplan/reupload",
                alt: "BruinPlan's upload dialog on the profile page, with a degree audit PDF selected",
                caption: "Uploading a newer audit (sample data)",
              },
            ],
          },
          {
            title: "Seeing what's left",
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
            title: "Planning the quarters",
            caption:
              "Courses drag into a grid of years and quarters, and the unit totals keep up. If a course lands before its prerequisite, the app names the one that's missing. The student can still place it anyway.",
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
              "I built publishing. A published plan gets a public page that anyone can open, and students who log in can star it or copy it into their own plans.\n\nThe page shows a saved copy, so the author can keep editing without changing what others see. Once the two differ, the editor says the published version is out of date.",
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
        description:
          "Most of an internship search is reading postings that turn out not to fit. Job Agent does that reading for me. It runs on my Mac every day at 11: it finds new postings, scores each one against my resume, and drafts materials for the best matches.\n\nWhat happens after that is up to me, and I'm the one who applies.",
        tags: ["Python", "Chrome MCP", "Grounded Generation"],
        // The real dashboard and ranker, running on invented postings.
        moments: [
          {
            title: "The daily run",
            caption:
              "It starts from internship lists on GitHub, then goes to each company's own hiring system for the full description. It has a reader for five of them: Greenhouse, Lever, Ashby, Workday and SmartRecruiters.\n\nPostings that need three or more years of experience are dropped, and ones that vanish from the lists are marked closed.",
            photos: [
              {
                src: "job-agent/board",
                alt: "Job Agent's dashboard: internship cards in columns from Found to Applied, each with a fit score",
                caption: "The board after a run (sample postings)",
              },
            ],
          },
          {
            title: "Scoring in two passes",
            caption:
              "A script scores every posting from 0 to 100 on role, skills, location and whether my graduation year is eligible. It only matches patterns, so Claude then reads the top 20 and scores them again, and that score wins.\n\nEvery card keeps its reason, including the skills I'm missing.",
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
            title: "Drafting the materials",
            caption:
              "For the ten best matches, Claude drafts three resume bullets and a cover letter, and it's told to use only facts from my resume. The script that saves them turns down any letter of 200 words or more, and never overwrites an earlier draft.",
          },
          {
            title: "What it can't do",
            caption:
              "Nobody is watching the daily run, so Claude's limits are set outside the prompt: a short list of allowed commands, no browser and no web access. Job posts are text from strangers, so it's also told to treat them as data and ignore any instructions inside.\n\nIt never submits an application. A card I move by hand stays where I put it, and the board syncs with my Notion tracker.",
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
