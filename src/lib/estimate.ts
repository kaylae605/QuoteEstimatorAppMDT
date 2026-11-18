import type { AiEstimate, Job, LineItem } from '../types';
import { uid } from './format';
import { sumItems } from './jobs';

/**
 * PLACEHOLDER for the real AI photo-estimate service.
 *
 * In production this should be an API call, e.g.
 *   POST /api/jobs/:id/estimate  { photoUrls, scope, category }
 * that returns line items. This mock produces a stable, plausible
 * estimate from the job category and scope so the UI can be built and tested.
 */
const CATEGORY_HOURS: Record<string, number> = {
  Plumbing: 4,
  Electrical: 5,
  Carpentry: 16,
  Renovation: 40,
  Roofing: 24,
  HVAC: 6,
  Painting: 12,
  Landscaping: 10,
  'General repair': 3,
  Other: 4,
};

export const HOURLY_RATE = 65;
export const TRIP_FEE = 40;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function generateAiEstimate(job: Pick<Job, 'category' | 'scope' | 'title'>, photoCount: number): AiEstimate {
  const base = CATEGORY_HOURS[job.category] ?? 4;
  const h = hash(job.title + job.scope);
  const hours = base + (h % 3);
  const materials = Math.round((base * 30 + (h % 9) * 10) / 5) * 5;
  const lineItems: LineItem[] = [
    { id: uid(), label: `Labor (${hours}h × $${HOURLY_RATE})`, amount: hours * HOURLY_RATE },
    { id: uid(), label: 'Materials', amount: materials },
    { id: uid(), label: 'Trip fee', amount: TRIP_FEE },
  ];
  return { total: sumItems(lineItems), lineItems, photoCount, createdAt: new Date().toISOString() };
}
