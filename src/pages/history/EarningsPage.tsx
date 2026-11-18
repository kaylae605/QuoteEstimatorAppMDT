import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Empty, MonthPicker, Pill } from '../../components/ui';
import { money, moneyWhole, monthKey, monthName, shortDate, toDate } from '../../lib/format';
import { amountDue } from '../../lib/jobs';
import { useMonth } from './shared';

export function EarningsPage() {
  const { state } = useStore();
  const { month, months, setMonth, query } = useMonth();

  const payments = state.jobs
    .flatMap((job) => job.payments.map((p) => ({ ...p, job })))
    .filter((p) => monthKey(p.receivedAt) === month)
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const collected = payments.reduce((s, p) => s + p.amount, 0);

  // Weekly buckets: 1–7, 8–14, 15–21, 22–end of month
  const [y, m] = month.split('-').map(Number) as [number, number];
  const lastDay = new Date(y, m, 0).getDate();
  const short = toDate(`${month}-01`).toLocaleDateString('en-US', { month: 'short' });
  const weeks = [
    { label: `${short} 1–7`, from: 1, to: 7 },
    { label: '8–14', from: 8, to: 14 },
    { label: '15–21', from: 15, to: 21 },
    { label: `22–${lastDay}`, from: 22, to: lastDay },
  ].map((w) => ({
    ...w,
    total: payments.filter((p) => {
      const d = toDate(p.receivedAt).getDate();
      return d >= w.from && d <= w.to;
    }).reduce((s, p) => s + p.amount, 0),
  }));
  const max = Math.max(1, ...weeks.map((w) => w.total));

  const outstandingJobs = state.jobs.filter((j) => j.status === 'completed' && amountDue(j) > 0);
  const outstanding = outstandingJobs.reduce((s, j) => s + amountDue(j), 0);
  const paidJobs = new Set(payments.map((p) => p.job.id)).size;
  const avg = paidJobs ? collected / paidJobs : 0;

  const exportCsv = () => {
    const rows = [
      ['Date', 'Job #', 'Job', 'Customer', 'Method', 'Amount'],
      ...payments.map((p) => [p.receivedAt.slice(0, 10), String(p.job.id), p.job.title, p.job.customer.name, p.method, p.amount.toFixed(2)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="Earnings" subtitle="Collected and outstanding payments" back={`/history${query}`} />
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

        <section className="card card--tight" style={{ padding: 13 }}>
          <div className="row">
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Collected by week</h2>
            <span className="text-xs secondary">{monthName(month)}</span>
          </div>
          <div className="bars" role="img" aria-label="Collected revenue by week">
            {weeks.map((w) => (
              <div key={w.label} className="bar-col">
                <span className="text-xs medium">{w.total ? moneyWhole(w.total) : '—'}</span>
                <div className={`bar${w.total ? '' : ' bar--empty'}`} style={{ height: `${(w.total / max) * 70}px` }} />
                <span className="secondary nowrap" style={{ fontSize: 10 }}>
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="grid-2" style={{ gap: 12 }}>
          <div className="stat">
            <span className="text-xs secondary">Outstanding</span>
            <span style={{ fontSize: 22, fontWeight: 700 }}>{moneyWhole(outstanding)}</span>
            <span className="secondary" style={{ fontSize: 10 }}>
              {outstandingJobs.length} completed job{outstandingJobs.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="stat">
            <span className="text-xs secondary">Avg. payment</span>
            <span style={{ fontSize: 22, fontWeight: 700 }}>{moneyWhole(avg)}</span>
            <span className="secondary" style={{ fontSize: 10 }}>
              Per paid job
            </span>
          </div>
        </div>

        <div className="row" style={{ marginTop: 4 }}>
          <h2 className="section-title">Recent payments</h2>
          <button type="button" className="link-btn" disabled={!payments.length} onClick={exportCsv}>
            Export CSV
          </button>
        </div>
        {payments.length === 0 ? (
          <Empty>No payments received in {monthName(month)}.</Empty>
        ) : (
          <section className="card list-card" style={{ padding: '0 13px' }}>
            {payments.map((p) => (
              <div key={p.id} className="list-row">
                <span className="stack" style={{ gap: 0 }}>
                  <span className="text-base semibold">{p.job.customer.name}</span>
                  <span className="text-xs secondary">
                    {shortDate(p.receivedAt)} · #{p.job.id} · {p.method}
                  </span>
                </span>
                <span className="semibold success" style={{ fontSize: 15 }}>
                  +{money(p.amount)}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
