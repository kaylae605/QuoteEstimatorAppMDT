import { Link } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { ChevronRight } from '../../components/Icons';
import { Empty, MonthPicker, Pill } from '../../components/ui';
import { money, monthKey, monthName, shortDate } from '../../lib/format';
import { isPaid } from '../../lib/jobs';
import { ACTIVITY_LABEL, useMonth } from './shared';

export function HistoryPage() {
  const { state, getJob } = useStore();
  const { month, months, setMonth, query } = useMonth();
  const inMonth = (iso?: string) => !!iso && monthKey(iso) === month;

  const payments = state.jobs.flatMap((j) => j.payments).filter((p) => inMonth(p.receivedAt));
  const collected = payments.reduce((s, p) => s + p.amount, 0);
  const quotesCreated = state.activity.filter((e) => e.type === 'ai_estimate' && inMonth(e.at)).length;
  const completed = state.jobs.filter((j) => j.status === 'completed' && inMonth(j.completedAt));
  const paidCount = completed.filter(isPaid).length;
  const recent = state.activity
    .filter((e) => inMonth(e.at) && e.type !== 'job_created')
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 3);

  return (
    <>
      <PageHeader title="History" subtitle="Completed work, earnings and activity" />
      <div className="page-body">
        <MonthPicker value={month} options={months} onChange={setMonth} />

        <section className="card" style={{ gap: 2 }}>
          <span className="eyebrow">Money received</span>
          <div className="row">
            <span style={{ fontSize: 32, fontWeight: 700, lineHeight: '42px' }}>{money(collected)}</span>
            <Pill tone="success" round>
              {payments.length} paid
            </Pill>
          </div>
          <span className="text-sm secondary">Collected in {monthName(month)} · Before expenses</span>
        </section>

        <div className="grid-2">
          <div className="stat">
            <span style={{ fontSize: 26, fontWeight: 700 }}>{quotesCreated}</span>
            <span className="text-sm secondary">Quotes created</span>
          </div>
          <div className="stat">
            <span style={{ fontSize: 26, fontWeight: 700 }}>{completed.length}</span>
            <span className="text-sm secondary">Jobs completed</span>
          </div>
        </div>

        <section className="card list-card">
          <Link to={`/history/completed${query}`} className="list-row">
            <span className="stack" style={{ gap: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>Completed jobs</span>
              <span className="text-sm secondary">
                {paidCount} paid · {completed.length - paidCount} awaiting payment
              </span>
            </span>
            <ChevronRight className="secondary" />
          </Link>
          <Link to={`/history/earnings${query}`} className="list-row">
            <span className="stack" style={{ gap: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>Earnings &amp; payments</span>
              <span className="text-sm secondary">View collected and outstanding</span>
            </span>
            <ChevronRight className="secondary" />
          </Link>
        </section>

        <div className="row" style={{ marginTop: 4 }}>
          <h2 className="section-title">Recent activity</h2>
          <Link to={`/history/activity${query}`} className="text-md medium brand">
            View all
          </Link>
        </div>
        {recent.length === 0 && <Empty>No activity this month.</Empty>}
        {recent.map((e) => {
          const job = getJob(e.jobId);
          if (!job) return null;
          return (
            <Link
              key={e.id}
              to={job.status === 'completed' ? `/history/completed/${job.id}` : `/jobs/${job.id}/progress`}
              className="card card--tight card--link"
              style={{ padding: 15, gap: 6 }}
            >
              <div className="row">
                <span style={{ fontSize: 15, fontWeight: 600 }}>{job.title}</span>
                {e.amount !== undefined && (
                  <span className={`semibold ${e.type === 'payment_received' ? 'success' : ''}`} style={{ fontSize: 15 }}>
                    {e.type === 'payment_received' ? '+' : ''}
                    {money(e.amount)}
                  </span>
                )}
              </div>
              <span className="text-sm secondary">
                {job.customer.name} · #{job.id} · {ACTIVITY_LABEL[e.type](e)} · {shortDate(e.at)}
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
