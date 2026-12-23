import type { Pictures } from '@/world/places';
import { caseStudies, frontendWork, readora } from './site';

/** Which image hangs on which screen in the forest, and where it leads when it is pressed. Copy lives in site.ts and walk.ts. */
const link = (id: string, label: string) => caseStudies.find((c) => c.id === id)?.links.find((l) => l.label === label)?.href;
export const PICTURES: Pictures = {
  starz: [
    { id: 'starz-rank', image: '/world/p/starz-rank.webp' },
    { id: 'starz-pages', image: '/world/p/starz-pages.webp' },
    { id: 'starz-chats', image: '/world/p/starz-chats.webp' },
  ],
  starzPhone: { id: 'starz-app', image: '/world/p/starz-app.webp', href: link('starz', 'Google Play') },
  kandy: [
    { id: 'kandy-site', image: '/media/work/kandy-cars.jpg', href: link('kandy', 'Live site') },
    { id: 'kandy-crm', image: '/media/work/kandy-crm.jpg', href: link('kandy', 'CRM Portal') },
  ],
  calling: { id: 'calling', image: '/world/p/calling.webp', href: link('calling', 'Demo') },
  sites: frontendWork.map((w) => ({ id: w.id, image: w.poster, video: w.preview, href: w.url })),
  readora: { id: 'readora', image: '/media/readora-poster.jpg', video: readora.video, href: readora.repo },
  career: 7,
};
