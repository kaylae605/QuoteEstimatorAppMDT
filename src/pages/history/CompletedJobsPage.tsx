import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Empty, MonthPicker, Pill } from '../../components/ui';
import { money, monthKey, shortDate } from '../../lib/format';
import { agreedTotal, isPaid, lastPayment } from '../../lib/jobs';
import { useMonth } from './shared';

type Filter = 'all' | 'paid' | 'unpaid';

export function CompletedJobsPage() {
  const { state } = useStore();
  const { month, months, setMonth, query } = useMonth();
  const [filter, setFilter] = useState<Filter>('all');

  const completed = state.jobs
    .filter((j) => j.status === 'completed' && j.completedAt && monthKey(j.completedAt) === month)
    .sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const paid = completed.filter(isPaid);
  const unpaid = completed.filter((j) => !isPaid(j));
  const shown = filter === 'paid' ? paid : filter === 'unpaid' ? unpaid : completed;
  const value = completed.reduce((s, j) => s + agreedTotal(j), 0);

  return (
    <>
      <PageHeader title="Completed Jobs" subtitle="Finished work and payment status" back={`/history${query}`} />
      <div className="page-body">
        <MonthPicker value={month} options={months} onChange={setMonth} />

        <section className="card row" style={{ flexDirection: 'row', alignItems: 'center' }}>
          <div className="stack" style={{ gap: 0 }}>
            <span style={{ fontSize: 30, fontWeight: 700, lineHeight: '39px' }}>{completed.length}</span>
            <span className="text-sm secondary">Jobs completed</span>
          </div>
          <div className="stack" style={{ gap: 2, width: 172 }}>
            <span style={{ fontSize: 23, fontWeight: 700 }}>{money(value)}</span>
            <span className="text-xs secondary">Final job value{unpaid.length ? ' · Not all paid' : ' · All paid'}</span>
          </div>
        </section>

        <div className="segmented" role="tablist" aria-label="Payment status">
          {(
            [
              ['all', `All ${completed.length}`],
              ['paid', `Paid ${paid.length}`],
              ['unpaid', `Unpaid ${unpaid.length}`],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`chip${filter === f ? ' selected' : ''}`}
              onClick={() => setFilter(f)}
            >
              {label}
            </button>
          ))}
        </div>

        {shown.length === 0 && <Empty>No {filter === 'all' ? '' : filter + ' '}jobs completed this month.</Empty>}
        {shown.map((job) => {
          const p = isPaid(job);
          const last = lastPayment(job);
          return (
            <Link key={job.id} to={`/history/completed/${job.id}`} className="card card--tight card--link" style={{ padding: 13, gap: 4 }}>
              <div className="row">
                <span style={{ fontSize: 15, fontWeight: 600 }}>{job.title}</span>
                <span className="semibold" style={{ fontSize: 15 }}>
                  {money(agreedTotal(job))}
                </span>
              </div>
              <span className="text-sm secondary">
                {job.customer.name} · #{job.id}
              </span>
              <div className="row" style={{ marginTop: 2 }}>
                <span className="text-xs secondary">Completed {shortDate(job.completedAt!)}</span>
                <Pill tone={p ? 'success' : 'danger'}>{p && last ? `Paid ${shortDate(last.receivedAt)}` : 'Unpaid'}</Pill>
              </div>
              <span className="text-xs semibold brand" style={{ marginTop: 4 }}>
                View Details
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
