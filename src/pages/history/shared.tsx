import { useSearchParams } from 'react-router-dom';
import { useStore } from '../../data/store';
import { monthKey } from '../../lib/format';
import type { ActivityEvent } from '../../types';

/**
 * Month selection for the History tab, kept in the URL (?month=2026-10)
 * so it carries across History sub-pages and survives refresh.
 */
export function useMonth() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const months = Array.from(new Set([monthKey(new Date()), ...state.activity.map((e) => monthKey(e.at))]))
    .sort()
    .reverse();
  const latestWithData = state.activity.length
    ? monthKey(state.activity.reduce((a, b) => (a.at > b.at ? a : b)).at)
    : months[0]!;
  const month = params.get('month') ?? latestWithData;
  const setMonth = (m: string) => setParams({ month: m }, { replace: true });
  return { month, months: months.includes(month) ? months : [month, ...months], setMonth, query: `?month=${month}` };
}

export const ACTIVITY_LABEL: Record<ActivityEvent['type'], (e: ActivityEvent) => string> = {
  job_created: () => 'Job created · Link shared',
  photos_received: (e) => `Customer sent ${e.detail ?? 'photos'}`,
  ai_estimate: (e) => `AI estimate created · v${e.version ?? 1}`,
  quote_sent: (e) => `Quote sent · v${e.version ?? 1}`,
  quote_updated: (e) => `Quote updated · v${e.version ?? 2}${e.detail ? ` · ${e.detail}` : ''}`,
  quote_accepted: (e) => `Customer accepted quote · v${e.version ?? 1}`,
  job_completed: () => 'Job completed',
  payment_received: (e) => `Payment received${e.detail ? ` · ${e.detail}` : ''}`,
};

export type ActivityFilter = 'all' | 'payments' | 'jobs' | 'quotes';
export const FILTER_TYPES: Record<ActivityFilter, ActivityEvent['type'][] | null> = {
  all: null,
  payments: ['payment_received'],
  jobs: ['job_created', 'photos_received', 'job_completed'],
  quotes: ['ai_estimate', 'quote_sent', 'quote_updated', 'quote_accepted'],
};
