import type { Plan, PlanId } from '../types';

// Placeholder pricing — replace with the team's real plans.
export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', monthlyPrice: 0, monthlyQuotes: 10, blurb: 'For trying things out' },
  { id: 'pro', name: 'Pro', monthlyPrice: 29, monthlyQuotes: 50, blurb: 'For busy solo contractors' },
  { id: 'business', name: 'Business', monthlyPrice: 79, monthlyQuotes: null, blurb: 'Unlimited quotes for teams' },
];

export const getPlan = (id: PlanId) => PLANS.find((p) => p.id === id) ?? PLANS[0]!;

export const JOB_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Carpentry',
  'Renovation',
  'Roofing',
  'HVAC',
  'Painting',
  'Landscaping',
  'General repair',
  'Other',
];

export const DEFAULT_CHECKLIST = [
  'Work finished as described',
  'Area cleaned up',
  'Customer walkthrough done',
  'Photos of finished work added',
];
