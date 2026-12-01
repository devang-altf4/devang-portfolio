/**
 * Every word and link on the site lives here, in the order the page shows it.
 * No invented metrics — only real product behavior, links, and captures.
 */

export const profile = {
  name: "Devang Gupta",
  role: "Software Engineer",
  location: "Mumbai, India",
  availability: "Available now",
  workMode: "open to remote or on-site",
  email: "maybedevang29@gmail.com",
  emailHref: `mailto:maybedevang29@gmail.com?subject=${encodeURIComponent("Hello from devangbuilds.me")}`,
  linkedin: "https://www.linkedin.com/in/devang-gupta-267475343/",
  github: "https://github.com/devang-altf4",
  whatsapp: `https://wa.me/918369743238?text=${encodeURIComponent("Hi Devang, I came across your portfolio.")}`,
  resume: "https://drive.google.com/file/d/1saDTBGs6mRUS7_QibwdvYu_IF5Lq-REe/view?usp=sharing",
  site: "https://devangbuilds.me",
} as const;

export interface Redaction {
  top: string;
  left: string;
  width: string;
  height: string;
}

export interface CaseStep {
  title: string;
  body: string;
  image: string;
  alt: string;
  /** "w/h", used to size the frame without cropping the screenshot. */
  aspect: string;
  /** Solid panels over customer data in the screenshot. */
  redactions?: Redaction[];
}

export interface CaseHighlight {
  label: string;
  detail: string;
}

export interface CaseStudy {
  id: "starz" | "kandy" | "calling";
  index: string;
  name: string;
  kicker: string;
  summary: string;
  /** Project preview image. */
  thumb: string;
  /** One extra line under the summary. */
  extra?: string;
  /** Optional system highlights for the release changelog. */
  highlights?: CaseHighlight[];
  stack: string[];
  links: { label: string; href: string }[];
  steps: CaseStep[];
}

export const caseStudies: CaseStudy[] = [
  {
    id: "starz",
    index: "01",
    name: "STARZ AI Engine",
    kicker: "Flagship · multi-agent growth platform",
    summary:
      "Three coordinated AI agents that rank a business on Google, build its landing pages and answer its customers — from one app.",
    thumb: "/assets/starz-ai-rank.png",
    extra: "AI Rank, AI Pages and AI Chats. Built the mobile client and shipped it to Google Play.",
    stack: ["React Native", "Next.js", "Python", "FastAPI", "Meta Graph API", "Tailwind CSS"],
    links: [
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.starz.android",
      },
      { label: "CRM Portal", href: "https://crm.starz.vip" },
    ],
    steps: [
      {
        title: "Local search, audited",
        body: "Scores Google Business Profile health, tracks local visibility and generates the keyword changes that move a listing up the map pack.",
        image: "/assets/starz-ai-rank.png",
        alt: "STARZ AI Rank dashboard with profile score and keyword audit",
        aspect: "1920/1363",
      },
      {
        title: "Three agents, one mobile app",
        body: "Built the mobile client and shipped it to Google Play, with every agent reporting into one shared workspace.",
        image: "/assets/starz-app-overview.jpg",
        alt: "STARZ mobile app showing its AI agents",
        aspect: "9/20",
      },
      {
        title: "Landing pages, generated",
        body: "Turns a business profile into a conversion-focused landing page with lead capture, previewed live before it publishes.",
        image: "/assets/starz-ai-pages.png",
        alt: "STARZ AI Pages generator with a landing page preview",
        aspect: "1920/1064",
      },
      {
        title: "Every conversation answered",
        body: "Replies to WhatsApp messages and Google reviews automatically, and scores each lead across both channels.",
        image: "/assets/starz-ai-chats.png",
        alt: "STARZ conversation console with a WhatsApp thread and lead score",
        aspect: "1672/941",
        redactions: [{ top: "68%", left: "78%", width: "21%", height: "24%" }],
      },
    ],
  },
  {
    id: "kandy",
    index: "02",
    name: "Kandy Cars CRM",
    kicker: "Automotive CRM · WhatsApp AI & delivery pipeline",
    summary:
      "End-to-end enquiry-to-handover system for a UAE showroom: instant WhatsApp car welcome, Hot/Warm/Cold auto-scoring, round-robin executive alerts with a 15-minute SLA timer, multilingual AI test-drive booking, and a 5-step post-sale delivery board.",
    thumb: "/media/work/kandy-cars.jpg",
    extra:
      "9-step automated pipeline from kandycars.vercel.app enquiry -> WhatsApp AI assistant (English, Hindi & Hinglish) -> Day 1 & Day 3 reminders -> Sales & Delivery teams.",
    highlights: [
      {
        label: "Auto-Scoring & 15m SLA",
        detail:
          "Hot (in-stock or AED 150k+), Warm (model or AED 40k–149k), Cold (open search). Round-robin assignment starts a 15-min callback timer that escalates to the manager if missed.",
      },
      {
        label: "WhatsApp AI Assistant",
        detail:
          "Answers showroom, stock & finance queries in English, Hindi or Hinglish, books 30-min Sat–Thu test drives automatically, hands price/discount questions to sales, and steps back when a human replies.",
      },
      {
        label: "Automated Follow-Ups",
        detail:
          "Sends Day 1 evening and Day 3 nudges if a buyer goes quiet and stops the instant they reply; rate-limit & misuse guards auto-escalate to sales.",
      },
      {
        label: "5-Step Delivery Handover",
        detail:
          "Dragging a lead to Sold opens a delivery tracker across Delivery Coordinator, Finance & Insurance, and Workshop/PDI (deposit/Emirates ID → finance → PDI → plates → handover).",
      },
    ],
    stack: ["Next.js", "TypeScript", "WhatsApp API", "AI Assistant", "Pipeline CRM", "Tailwind CSS"],
    links: [
      { label: "Live site", href: "https://kandycars.vercel.app" },
      { label: "CRM Portal", href: "https://kandy-cars-crm.vercel.app" },
    ],
    steps: [
      {
        title: "Showroom website & instant enquiry",
        body: "Buyers browse American muscle stock in Sharjah, pick a vehicle or request a model with their AED budget, and immediately receive a WhatsApp message with the car photo and details.",
        image: "/media/work/kandy-cars.jpg",
        alt: "Kandy Cars UAE showroom website",
        aspect: "1280/800",
      },
      {
        title: "One board: Pipeline, SLA & Delivery",
        body: "Every enquiry lands on the CRM board scored Hot, Warm, or Cold, assigns a sales executive with a 15-minute call-back timer, tracks New → Sold, and launches a 5-step delivery checklist upon sale.",
        image: "/media/work/kandy-crm.jpg",
        alt: "Kandy Cars CRM board sign-in and workflow overview",
        aspect: "1280/800",
      },
    ],
  },
  {
    id: "calling",
    index: "03",
    name: "AI Calling Agent",
    kicker: "Real-time voice AI",
    summary:
      "An outbound voice agent that calls leads, learns what their business needs and books a strategy call — and you can talk to it live.",
    thumb: "/assets/ai-calling-agent-live.webp",
    stack: ["FastAPI", "Python", "Twilio", "Pipecat", "Gemini Live", "WebSockets"],
    links: [
      {
        label: "Demo",
        href: "https://callingagent-czbzdkg7eccub6d9.centralindia-01.azurewebsites.net/",
      },
    ],
    steps: [
      {
        title: "A live call, from the browser",
        body: "Speech-to-speech conversation in natural Hinglish, streamed full-duplex between the browser, Twilio and Gemini Live over WebSockets.",
        image: "/assets/ai-calling-agent-live.webp",
        alt: "AI Calling Agent workspace with the live voice demo",
        aspect: "1860/1125",
      },
      {
        title: "A list becomes a call queue",
        body: "Upload a CSV of leads and the agent works through them, one outbound call at a time.",
        image: "/assets/ai-calling-agent-live.webp",
        alt: "Campaign lead upload in the AI Calling Agent",
        aspect: "1860/1125",
      },
      {
        title: "Every call, written back",
        body: "Each call's business, need, interest and meeting booking lands in the pipeline automatically.",
        image: "/assets/ai-calling-agent-live.webp",
        alt: "Lead pipeline table in the AI Calling Agent",
        aspect: "1860/1125",
      },
    ],
  },
];

export interface FrontendWork {
  id: string;
  index: string;
  name: string;
  kicker?: string;
  line: string;
  url: string;
  /** Optional live looping mp4 preview; falls back cleanly to poster image when omitted. */
  preview?: string;
  poster: string;
}

export const frontendWork: FrontendWork[] = [
  {
    id: "brickell",
    index: "01",
    name: "Brickell Arch",
    kicker: "Interactive Real Estate",
    line: "1395 Brickell Avenue, Miami — choose a floor and the tower answers, residence by residence.",
    url: "https://brickell-arch.vercel.app/",
    preview: "/media/work/brickell.mp4",
    poster: "/media/work/brickell.jpg",
  },
  {
    id: "vvgp",
    index: "02",
    name: "VVGP",
    kicker: "Editorial Frontend",
    line: "A Miami brand advisory studio framed around a looping architectural film and clean editorial typography.",
    url: "https://sample2-ruddy.vercel.app/",
    preview: "/media/work/vvgp-loop.mp4",
    poster: "/media/work/vvgp-loop.jpg",
  },
  {
    id: "bellavierre",
    index: "03",
    name: "Bellavierre",
    kicker: "Luxury Real Estate",
    line: "A Dubai property team for overseas investors, sold on the view.",
    url: "https://bellavierre-demo.vercel.app/",
    preview: "/media/work/bellavierre.mp4",
    poster: "/media/work/bellavierre.jpg",
  },
  {
    id: "altimate",
    index: "04",
    name: "Altimate",
    kicker: "Luxury Interiors",
    line: "Luxury interior design and fit-out for villas across Dubai.",
    url: "https://altimate-demo.vercel.app/",
    preview: "/media/work/altimate.mp4",
    poster: "/media/work/altimate.jpg",
  },
  {
    id: "moki",
    index: "05",
    name: "Moki Systems",
    kicker: "AI Studio · Scroll Motion",
    line: "An AI automation studio, with scroll-driven visuals and a built-in Gemini assistant.",
    url: "https://www.mokisystems.us/",
    preview: "/media/work/moki.mp4",
    poster: "/media/work/moki.jpg",
  },
  {
    id: "dayaar",
    index: "06",
    name: "Dayaar Real Estate",
    kicker: "Interactive Market Data",
    line: "A Mumbai property consultancy with interactive market data across six zones.",
    url: "https://dayaarrealestate.com/",
    preview: "/media/work/dayaar.mp4",
    poster: "/media/work/dayaar.jpg",
  },
  {
    id: "marie-chavez",
    index: "07",
    name: "Marie C. Chavez Law",
    kicker: "Cinematic Law Firm",
    line: "A bilingual immigration attorney's site that walks you from the courthouse steps to a first conversation.",
    url: "https://marie-chavez-law-demo.vercel.app/",
    preview: "/media/work/marie-chavez.mp4",
    poster: "/media/work/marie-chavez.jpg",
  },
];

export const readora = {
  name: "Readora",
  summary:
    "An offline-first mobile e-reader: local document parsing, SQLite storage and gestural reading, with no network in the loop.",
  stack: ["React Native", "Expo", "TypeScript", "Zustand", "SQLite", "FastAPI", "PyMuPDF"],
  highlights: ["Offline document parsing", "Local SQLite library", "Gesture-driven reading"],
  video: "/media/work/readora.mp4",
  repo: "https://github.com/devang-altf4/Readora",
} as const;


export const copy = {
  description: "Devang Gupta, software engineer in Mumbai. AI agents, real-time voice, mobile apps and the web.",
  nav: { label: "Primary navigation", pipeline: "Pipeline", log: "Log", contact: "Contact", resume: "Résumé ↗" },
  location: { city: "Mumbai", timezone: "Asia/Kolkata", timeLabel: "Local time in Mumbai" },
  hero: {
    heading: "Devang Gupta",
    status: "AVAILABLE NOW · MUMBAI",
    /** Real numbers from the résumé; nothing here is invented. */
    proof: [
      { value: "1", label: "app shipped to the Google Play Store" },
      { value: "<600 ms", label: "voice-agent response, down from 3.8 s" },
      { value: "Jun ’26", label: "Employee of the Month, STARZ AI" },
    ],
    proofLabel: "Highlights",
    lead: "Software engineer. I ship AI agents, real-time voice, mobile apps and the web — remote or on‑site.",
    action: "Hire me →",
    scroll: "SCROLL TO FOLLOW THE CURRENT ↓",
    loading: "Initializing pipeline",
    terminal: ["$ git push origin main", "✓ build passed", "✓ deployed devangbuilds.me"],
  },
  /** The scroll-played film between the hero and the pipeline. */
  reel: {
    label: "How I build",
    idea: "Got an *idea?*",
    wireframe: "First, a rough *wireframe.*",
    designed: "Every screen, *fully designed.*",
    wired: "Wired up, *end to end.*",
    nodes: ["App", "API", "AI agent", "Database"],
    steps: ["Idea.", "Design.", "Build.", "Ship."],
    handoff: "Here's what I've *shipped.*",
  },
  pipeline: {
    heading: "Follow the *current.*",
    subheading: "Four modules. Every one shipped.",
    open: "Open module →",
    modulesLabel: "Pipeline modules",
    projects: "Projects",
  },
  work: {
    back: "← Back to the pipeline",
    next: "Next module →",
    liveSite: "Live site",
    source: "Source",
    mobileKicker: "Mobile · offline reading",
    starzMobileKicker: "Mobile · AI business toolkit",
    starzMobileHighlights: ["Built the mobile client and shipped it to Google Play.", "AI Rank, AI Pages and AI Chats report into one shared workspace."],
    footage: "Readora reading and library preview",
    shipped: "SHIPPED",
    live: "LIVE",
    changelog: "changelog",
    dependencies: "dependencies:",
    browser: "Website preview",
  },
  career: {
    heading: "git log --career",
    head: "HEAD -> main · open to work",
    employeeTag: "tag: employee-of-the-month",
    hackathonTag: "tag: techvanza-2nd",
  },
  contact: {
    heading: "Ready to ship something *together?*",
    deploy: "DEPLOY",
    hold: "Press and hold",
    touch: "Tap to deploy",
    deployed: "✓ Deployed. Pick a channel:",
    whatsapp: "WhatsApp",
    email: "Email",
    resume: "Résumé",
    linkedin: "LinkedIn",
    github: "GitHub",
    status: "build passing · available now",
    workMode: "remote or on-site",
  },
} as const;

export const anchors = { top: "#top", pipeline: "#pipeline", log: "#log", contact: "#contact" } as const;

export const routes = {
  top: `/${anchors.top}`,
  pipeline: `/${anchors.pipeline}`,
  log: `/${anchors.log}`,
  contact: `/${anchors.contact}`,
  work: (slug: string) => `/work/${slug}`,
  module: (slug: ModuleSlug) => `/${anchors.pipeline}?m=${slug}`,
} as const;
export const media = {
  portrait: { webp: "/media/devang-cutout.webp", png: "/media/devang-cutout.png", alt: profile.name },
  readoraPoster: "/media/readora-poster.jpg",
} as const;

export type ModuleSlug = "ai" | "voice" | "frontend" | "mobile";
export type ModuleProject =
  | { kind: "case"; data: CaseStudy }
  | { kind: "frontend"; data: FrontendWork }
  | { kind: "readora"; data: typeof readora }
  | { kind: "starz-mobile"; data: CaseStudy };

export interface Module {
  slug: ModuleSlug;
  label: string;
  color: string;
  tagline: string;
  bullets: string[];
  intro: string;
  projects: ModuleProject[];
}

function getCase(id: CaseStudy["id"]): CaseStudy {
  const study = caseStudies.find((project) => project.id === id);
  if (!study) throw new Error(`Missing case study: ${id}`);
  return study;
}

const starz = getCase("starz");

export const modules: Module[] = [
  {
    slug: "ai",
    label: "AI Products",
    color: "#facc15",
    tagline: "From first enquiry to handover",
    bullets: ["Multi-agent business tools", "Google Business Profile audits", "Landing-page generation", "WhatsApp lead scoring and test-drive booking"],
    intro: "Two systems that take work off a team’s plate, from growing a business on Google to getting a buyer into the showroom.",
    projects: [{ kind: "case", data: starz }, { kind: "case", data: getCase("kandy") }],
  },
  {
    slug: "voice",
    label: "Voice AI",
    color: "#a78bfa",
    tagline: "Real time, real calls",
    bullets: ["Twilio, Pipecat and Gemini Live", "Hinglish conversation", "VAD interruption handling", "CSV lead queues", "WhatsApp follow-ups"],
    intro: "A live calling agent that can hold a Hinglish conversation, handle interruptions and book the next call.",
    projects: [{ kind: "case", data: getCase("calling") }],
  },
  {
    slug: "frontend",
    label: "Frontend",
    color: "#22d3ee",
    tagline: "Places you can explore",
    bullets: ["3D real estate exploration", "Scroll-driven motion", "Editorial typography and film", "Interactive property data", "Bilingual experiences"],
    intro: "Seven websites across real estate, design, automation and law, with motion and interaction shaped around each subject.",
    projects: frontendWork.map((data) => ({ kind: "frontend", data })),
  },
  {
    slug: "mobile",
    label: "Mobile",
    color: "#34d399",
    tagline: "Built for the phone in your hand",
    bullets: [...readora.highlights, "Mobile apps shipped to Google Play"],
    intro: "An offline reading app and a business toolkit shipped to phones through Google Play.",
    projects: [{ kind: "readora", data: readora }, { kind: "starz-mobile", data: starz }],
  },
];

export const frontendDetails: Record<string, { stack: string[]; highlights: string[] }> = {
  brickell: { stack: ["JavaScript"], highlights: ["Interactive floor selection", "Residence details by floor"] },
  vvgp: { stack: ["React", "Vite", "GSAP"], highlights: ["Looping architectural film"] },
  bellavierre: { stack: ["React", "GSAP"], highlights: ["Property showcase for overseas investors"] },
  altimate: { stack: ["React", "GSAP"], highlights: ["Interior design and fit-out portfolio"] },
  moki: { stack: ["Three.js", "Gemini"], highlights: ["Scroll-driven motion", "Built-in Gemini assistant"] },
  dayaar: { stack: ["React"], highlights: ["Interactive market data across six Mumbai zones"] },
  "marie-chavez": { stack: ["Three.js"], highlights: ["Bilingual interface", "Scroll-driven storytelling"] },
};

export const timeline = [
  {
    year: 2026, when: "Oct 2026 – now", title: "Open to work", where: "Mumbai · remote or on-site",
    bullets: ["Taking full-time roles and freelance builds."],
  },
  {
    year: 2026, marker: "employee", when: "Jun 2026", title: "Employee of the Month", where: "STARZ AI", bullets: [],
  },
  {
    year: 2026, when: "May – Sep 2026", title: "Application Developer", where: "STARZ AI, Mumbai",
    bullets: [
      "Shipped five AI products (Posts, Ads, Pages, Chats, Rank) and client CRM apps to Google Play with Flutter, Firebase and Cloud Run",
      "Built a real-time AI calling agent (FastAPI, Gemini Live, Twilio) with Firestore lead tracking and WhatsApp follow-ups",
      "Automated short-video production with FFmpeg, Whisper and Gemini, cutting turnaround from 10 to 7 minutes",
    ],
  },
  {
    year: 2026, marker: "hackathon", when: "Feb 2026", title: "2nd place, Techvanza 2026 Hackathon", where: "Usha Pravin Gandhi College", bullets: [],
  },
  {
    year: 2025, marker: "branch", when: "Dec 2025 – Apr 2026", title: "Full Stack Developer Intern", where: "Inspiring Infosys (SellwellOne), Vasai",
    bullets: ["E-commerce SaaS for Amazon sellers", "Amazon SP-API catalogue sync and order reconciliation"],
  },
  {
    year: 2025, marker: "branch", when: "Jan – Jun 2025", title: "Full Stack Developer Intern", where: "Sparklog Ventures LLP, Bengaluru (remote)",
    bullets: ["Next.js/React features on PostgreSQL, Supabase and MongoDB", "Code reviews, testing, deployments"],
  },
  {
    year: 2023, when: "Jun 2023 – Jun 2026", title: "B.Sc. Information Technology", where: "Shree L. R. Tiwari College of Engineering, University of Mumbai", bullets: [],
  },
] as const;
