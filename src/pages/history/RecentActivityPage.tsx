import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Empty, MonthPicker } from '../../components/ui';
import { dayKey, fullDate, money, monthKey, shortDate } from '../../lib/format';
import { ACTIVITY_LABEL, FILTER_TYPES, useMonth, type ActivityFilter } from './shared';
import type { ActivityEvent } from '../../types';

const FILTERS: [ActivityFilter, string][] = [
  ['all', 'All activity'],
  ['payments', 'Payments'],
  ['jobs', 'Jobs'],
  ['quotes', 'Quotes'],
];

export function RecentActivityPage() {
  const { state, getJob } = useStore();
  const { month, months, setMonth, query } = useMonth();
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const types = FILTER_TYPES[filter];
  const events = state.activity
    .filter((e) => monthKey(e.at) === month && (!types || types.includes(e.type)))
    .sort((a, b) => b.at.localeCompare(a.at));

  const groups = new Map<string, ActivityEvent[]>();
  for (const e of events) {
    const k = dayKey(e.at);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }

  return (
    <>
      <PageHeader title="Recent activity" subtitle="Everything that happened, by day" back={`/history${query}`} />
      <div className="page-body">
        <MonthPicker value={month} options={months} onChange={setMonth} />
        <div className="chips" role="tablist" aria-label="Filter activity">
          {FILTERS.map(([f, label]) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`chip${filter === f ? ' selected' : ''}`}
              style={{ padding: '7px 11px', borderRadius: 10 }}
              onClick={() => setFilter(f)}
            >
              {label}
            </button>
          ))}
        </div>

        {events.length === 0 && <Empty>No activity to show.</Empty>}
        {[...groups.entries()].map(([day, list]) => (
          <section key={day} className="stack-8" style={{ marginTop: 6 }}>
            <h3 className="text-md semibold secondary">{fullDate(list[0]!.at)}</h3>
            {list.map((e) => {
              const job = getJob(e.jobId);
              if (!job) return null;
              const isPayment = e.type === 'payment_received';
              return (
                <Link
                  key={e.id}
                  to={job.status === 'completed' ? `/history/completed/${job.id}` : `/jobs/${job.id}/progress`}
                  className="card card--tight card--link"
                  style={{ padding: 15, gap: 4 }}
                >
                  <div className="row">
                    <span style={{ fontSize: 15, fontWeight: 600 }} className="truncate">
                      {job.title}
                    </span>
                    {e.amount !== undefined && (
                      <span className={`semibold nowrap ${isPayment ? 'success' : ''}`} style={{ fontSize: 15 }}>
                        {isPayment ? '+' : ''}
                        {money(e.amount)}
                      </span>
                    )}
                  </div>
                  <span className="text-sm secondary">
                    {job.customer.name} · #{job.id}
                  </span>
                  <span className="text-sm">
                    {ACTIVITY_LABEL[e.type](e)} · {shortDate(e.at)}
                  </span>
                </Link>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
