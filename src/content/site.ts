/**
 * Every fact and link on the site lives here. How it is phrased along the walk is in walk.ts.
 * No invented metrics: only real product behavior, links and captures.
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

export interface CaseStep {
  title: string;
  body: string;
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
      },
      {
        title: "Three agents, one mobile app",
        body: "Built the mobile client and shipped it to Google Play, with every agent reporting into one shared workspace.",
      },
      {
        title: "Landing pages, generated",
        body: "Turns a business profile into a conversion-focused landing page with lead capture, previewed live before it publishes.",
      },
      {
        title: "Every conversation answered",
        body: "Replies to WhatsApp messages and Google reviews automatically, and scores each lead across both channels.",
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
      },
      {
        title: "One board: Pipeline, SLA & Delivery",
        body: "Every enquiry lands on the CRM board scored Hot, Warm, or Cold, assigns a sales executive with a 15-minute call-back timer, tracks New → Sold, and launches a 5-step delivery checklist upon sale.",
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
      },
      {
        title: "A list becomes a call queue",
        body: "Upload a CSV of leads and the agent works through them, one outbound call at a time.",
      },
      {
        title: "Every call, written back",
        body: "Each call's business, need, interest and meeting booking lands in the pipeline automatically.",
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
    line: "Luxury interior design and fit-\u2060out for villas across Dubai.",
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
} as const;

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
      "Shipped one app with five AI products in it (Posts, Ads, Pages, Chats, Rank) to Google Play and built client CRM apps, with Flutter, Firebase and Cloud Run",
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
