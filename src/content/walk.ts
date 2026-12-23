import { caseStudies, frontendDetails, frontendWork, profile, readora, timeline } from './site';
import { BEATS, lanternAt } from '@/world/story';

/**
 * The words along the walk, and the point of the walk where each of them is read.
 * Positions are story positions: whole number = chapter, fraction = how far through it. See src/world/story.ts.
 * Facts and links come from site.ts; only the phrasing that belongs to the forest is written here.
 */
export type Turn = { at: number; tall?: number; title: string; body: string };
const study = (id: 'starz' | 'kandy' | 'calling') => caseStudies.find((c) => c.id === id)!;
const href = (id: 'starz' | 'kandy' | 'calling', label: string) => study(id).links.find((l) => l.label === label)!.href;
const spread = (k: keyof typeof BEATS, n: number, i: number) => +(BEATS[k][0] + ((BEATS[k][1] - BEATS[k][0]) * i) / n).toFixed(4);

export const hero = {
  on: -1, off: 0.4,
  title: 'Software engineer in Mumbai.',
  lead: 'I build AI agents, real-time voice, mobile apps and websites. Available now, remote or on-site.',
  work: 'See the work', resume: 'Résumé',
  crane: 'That paper crane is my résumé, folded.', flat: 'Read it flat',
};

/** Said above the trees, one strip of paper per line. */
export const above = { on: 1.13, off: 1.74, lines: ['I shipped an app to Google Play,', 'cut a voice agent’s reply time', 'from 3.8 s to under 600 ms,', 'and was Employee of the Month', 'at STARZ AI in June 2026.'] };

export const starz = {
  on: 2.06, off: 2.94, name: study('starz').name, stack: study('starz').stack,
  lead: 'Three coordinated AI agents that rank a business on Google, build its landing pages and answer its customers, all from one app.',
  turns: ['Local search, audited', 'Landing pages, generated', 'Every conversation answered', 'Three agents, one mobile app'].map((title, i): Turn => ({ title, at: i ? spread('starz', 4, i) : 2, body: study('starz').steps.find((s) => s.title === title)!.body })),
  links: [{ label: 'Get it on Google Play', href: href('starz', 'Google Play') }, { label: 'CRM portal', href: href('starz', 'CRM Portal') }],
};

export const kandy = {
  on: 3.07, off: 3.91, name: study('kandy').name, stack: study('kandy').stack,
  lead: 'An enquiry-to-handover system for a car showroom in the UAE.',
  turns: [
    { at: 3, title: 'Enquire, get an answer', body: 'Buyers browse American muscle stock in Sharjah, pick a car or name a budget, and a WhatsApp message with the photo and details arrives at once.' },
    { at: 3.33, title: 'A WhatsApp assistant', body: 'It answers stock and finance questions in English, Hindi or Hinglish, books 30-minute test drives, and steps back when a person replies.' },
    { at: 3.5, title: 'Scored and timed', body: 'Every lead is Hot, Warm or Cold and goes to the next executive in turn. A 15-minute call-back timer alerts the manager if it is missed.' },
    { at: 3.62, title: 'Polite follow-ups', body: 'A nudge on the evening of Day 1 and on Day 3 if a buyer goes quiet. It stops the moment they reply.' },
    { at: 3.74, title: 'Handover in five steps', body: 'Drag a lead to Sold and a delivery board opens: deposit and Emirates ID, finance, inspection, plates, handover.' },
  ] as Turn[],
  links: [{ label: 'Visit the showroom', href: href('kandy', 'Live site') }, { label: 'CRM portal', href: href('kandy', 'CRM Portal') }],
};

export const calling = {
  on: 4.09, off: 4.89, offTall: 4.52, name: study('calling').name, stack: study('calling').stack,
  lead: 'An outbound voice agent that calls leads, learns what their business needs and books a strategy call.',
  turns: study('calling').steps.map((s, i): Turn => ({ at: [4, 4.4, 4.64][i], tall: [4, 4.27, 4.39][i], title: s.title, body: s.body })),
  links: [{ label: 'Talk to it live', href: href('calling', 'Demo') }],
  pond: { on: 4.14, onTall: 4.54, hint: 'Tap the water. The crane answers as fast as the agent did.', before: 'First build', now: 'Now', call: 'Call the crane', slow: 3.8, fast: 0.6 },
};

export const sites = {
  on: 4.985, off: 5.975, name: 'Seven websites',
  items: frontendWork.map((w, i) => ({ id: w.id, at: i ? spread('sites', frontendWork.length, i) : 4.9, name: w.name, kind: w.kicker ?? '', line: w.line.replace(' — ', ': '), stack: frontendDetails[w.id]?.stack ?? [], url: w.url })),
};

export const reader = {
  on: 6.1, off: 6.9, name: readora.name, signal: 'No signal out here. Readora doesn’t need one.', stack: readora.stack,
  lead: 'An offline-first e-reader for Android. It parses documents on the phone, keeps the library in SQLite and turns pages by gesture, with no network in the loop.',
  links: [{ label: 'Read the source', href: readora.repo }],
};

/** Oldest first: you climb towards today. Each entry is one lantern on the steps. */
export const career = {
  on: 7.03, off: 7.97, name: 'The climb so far',
  steps: [...timeline].reverse().map((e, i) => ({ at: +(lanternAt(i, timeline.length) - 0.02).toFixed(4), title: e.title, where: e.where, when: e.when, bullets: e.bullets as readonly string[] })),
};

export const letter = {
  on: 8.56, name: 'Write back.', lead: 'I’m in Mumbai, available now, for remote or on-site work.',
  links: { whatsapp: profile.whatsapp, email: profile.emailHref, linkedin: profile.linkedin, github: profile.github, resume: profile.resume },
};

/** Where the menu and #links put you: inside the chapter, with its first shot already composed. */
export const REST = { top: 0, starz: 2.2, kandy: 3.28, calling: 4.24, sites: 5.045, readora: 6.4, career: 7.13, contact: 9 } as const;
export type Stop = keyof typeof REST;
