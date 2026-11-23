import type { Job, LineItem, QuoteVersion } from '../types';
import { toDate } from './format';

export const sumItems = (items: LineItem[]) =>
  Math.round(items.reduce((s, i) => s + (Number.isFinite(i.amount) ? i.amount : 0), 0) * 100) / 100;

/** Quotes the customer has actually seen (excludes the AI draft). */
export const sentQuotes = (job: Job) =>
  job.quotes.filter((q) => q.kind === 'sent' || q.kind === 'adjustment');

export const latestSentQuote = (job: Job): QuoteVersion | undefined => sentQuotes(job).at(-1);

export const latestAccepted = (job: Job): QuoteVersion | undefined =>
  [...job.quotes].reverse().find((q) => q.kind === 'accepted');

/** The price both sides have agreed on (falls back to the latest sent quote). */
export const agreedTotal = (job: Job) =>
  latestAccepted(job)?.total ?? latestSentQuote(job)?.total ?? job.aiEstimate?.total ?? 0;

/** Line items behind the agreed price. */
export const agreedLineItems = (job: Job): LineItem[] =>
  latestAccepted(job)?.lineItems ?? latestSentQuote(job)?.lineItems ?? job.aiEstimate?.lineItems ?? [];

export const paidTotal = (job: Job) => job.payments.reduce((s, p) => s + p.amount, 0);

export const amountDue = (job: Job) => Math.max(0, agreedTotal(job) - paidTotal(job));

export const isPaid = (job: Job) => job.status === 'completed' && amountDue(job) === 0 && job.payments.length > 0;

export const lastPayment = (job: Job) => job.payments.at(-1);

/** v1 is the first quote sent; every adjustment after that bumps the version. */
export const nextVersion = (job: Job) => {
  const sent = sentQuotes(job);
  return sent.length ? Math.max(...sent.map((q) => q.version)) + 1 : 1;
};

export const checklistProgress = (job: Job) => ({
  done: job.checklist.filter((c) => c.done).length,
  total: job.checklist.length,
});

export type Tone = 'success' | 'brand' | 'navy' | 'neutral' | 'danger';

export function statusPill(job: Job, today = new Date()): { label: string; tone: Tone } {
  switch (job.status) {
    case 'awaiting_photos':
      return { label: 'Awaiting photos', tone: 'neutral' };
    case 'needs_quote':
      return { label: 'Quote needed', tone: 'navy' };
    case 'quote_sent':
      return { label: 'Awaiting approval', tone: 'brand' };
    case 'approved':
      if (job.startDate && toDate(job.startDate) > today) return { label: 'Scheduled', tone: 'brand' };
      return { label: 'In progress', tone: 'success' };
    case 'completed':
      return isPaid(job) ? { label: 'Paid', tone: 'success' } : { label: 'Unpaid', tone: 'danger' };
  }
}

export const generateJobCode = (existing: string[]) => {
  let code = '';
  do {
    code = String(Math.floor(100000 + Math.random() * 900000));
  } while (existing.includes(code));
  return code;
};

/** Path the customer opens. Includes the GitHub Pages folder when the app is published there. */
export const customerPath = (job: { code: string }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/c/${job.code}`;
};

/** Absolute link the contractor copies or texts. It uses whatever address the app is open on. */
export const customerLink = (job: { code: string }) => {
  if (typeof window === 'undefined') return customerPath(job);
  return `${window.location.origin}${customerPath(job)}`;
};
