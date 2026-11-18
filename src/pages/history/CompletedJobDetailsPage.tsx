import { useEffect, useState } from 'react';
import { useStore } from '../../data/store';
import { JobNotFound, useJobFromParams } from '../../data/useJob';
import { PageHeader } from '../../components/Layout';
import { XIcon } from '../../components/Icons';
import { Field, PhotoStrip, Pill, useToast } from '../../components/ui';
import { LineItemList } from '../../components/LineItems';
import { longDate, money, shortDate, uid } from '../../lib/format';
import { agreedLineItems, agreedTotal, amountDue, isPaid, lastPayment, paidTotal } from '../../lib/jobs';
import type { CostItem, PaymentMethod } from '../../types';
import { ACTIVITY_LABEL } from './shared';

const METHODS: PaymentMethod[] = ['Card', 'Cash', 'Check', 'Bank transfer'];

export function CompletedJobDetailsPage() {
  const job = useJobFromParams();
  const { state, recordPayment, updateCosts } = useStore();
  const toast = useToast();
  const [costs, setCosts] = useState<CostItem[]>(job?.costs ?? []);
  const [method, setMethod] = useState<PaymentMethod>('Card');

  // keep local cost edits in sync if the job changes underneath
  useEffect(() => {
    if (job) setCosts(job.costs);
  }, [job?.id]);

  if (!job) return <JobNotFound />;

  const total = agreedTotal(job);
  const paid = isPaid(job);
  const due = amountDue(job);
  const last = lastPayment(job);
  const revenue = paidTotal(job) || total;
  const costTotal = costs.reduce((s, c) => s + (Number.isFinite(c.amount) ? c.amount : 0), 0);
  const profit = revenue - costTotal;
  const margin = revenue ? (profit / revenue) * 100 : 0;
  const costsDirty = JSON.stringify(costs) !== JSON.stringify(job.costs);

  const timeline = state.activity
    .filter((e) => e.jobId === job.id && e.type !== 'job_created' && e.type !== 'photos_received')
    .sort((a, b) => a.at.localeCompare(b.at));

  const setCost = (id: string, patch: Partial<CostItem>) => setCosts((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  return (
    <>
      <PageHeader title="View Details" subtitle={`Job #${job.id} · ${job.title}`} back={true} />
      <div className="page-body page-body--loose">
        <section className="card" style={{ padding: 14, gap: 4 }}>
          <div className="row">
            <span style={{ fontSize: 15, fontWeight: 600 }}>{job.customer.name}</span>
            <Pill tone={paid ? 'success' : 'danger'}>{paid ? 'PAID' : job.status === 'completed' ? 'UNPAID' : 'IN PROGRESS'}</Pill>
          </div>
          <div className="row">
            <span style={{ fontSize: 29, fontWeight: 700, lineHeight: '39px' }}>{money(total)}</span>
            <span className="text-sm secondary">{paid && last ? `Paid ${shortDate(last.receivedAt)}` : `${money(due)} due`}</span>
          </div>
          <span className="text-sm secondary">
            {job.completedAt ? `Completed ${shortDate(job.completedAt)} · ` : ''}
            {job.customer.address.split(',')[0]}
          </span>
        </section>

        <section className="card">
          <h2 className="card-title">Payment details</h2>
          {job.payments.map((p) => (
            <div key={p.id} className="stack-8">
              <div className="line text-md">
                <span className="secondary">Revenue received</span>
                <span className="semibold">{money(p.amount)}</span>
              </div>
              <div className="line text-md">
                <span className="secondary">Payment method</span>
                <span className="semibold">{p.method}</span>
              </div>
              <div className="line text-md">
                <span className="secondary">Date received</span>
                <span className="semibold">{longDate(p.receivedAt)}</span>
              </div>
            </div>
          ))}
          {job.payments.length === 0 && <p className="text-md muted">No payment recorded yet.</p>}
          {due > 0 && job.status === 'completed' && (
            <div className="stack-8" style={{ borderTop: job.payments.length ? '1px solid var(--border)' : 0, paddingTop: job.payments.length ? 12 : 0 }}>
              <Field label={`Record ${money(due)} payment`} htmlFor="pay-method">
                <select id="pay-method" className="select" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                  {METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  recordPayment(job.id, due, method);
                  toast(`${money(due)} payment recorded`);
                }}
              >
                Mark as paid · {money(due)}
              </button>
            </div>
          )}
        </section>

        <section className="card" style={{ gap: 8 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>Final line items</h2>
          <LineItemList items={agreedLineItems(job)} size={13} />
          <div className="divider" />
          <div className="row bold">
            <span style={{ fontSize: 15 }}>Final total</span>
            <span style={{ fontSize: 18 }}>{money(total)}</span>
          </div>
        </section>

        <section className="card">
          <div className="row">
            <h2 className="card-title">Costs</h2>
            <span className="semibold" style={{ fontSize: 15 }}>
              {money(costTotal)}
            </span>
          </div>
          {costs.map((c) => (
            <div key={c.id} className="line-edit" style={{ gridTemplateColumns: '1fr 110px 28px' }}>
              <input
                className="input input--muted"
                value={c.label}
                aria-label="Cost description"
                placeholder="Cost"
                onChange={(e) => setCost(c.id, { label: e.target.value })}
              />
              <div className="money-input">
                <input
                  className="input input--muted"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  aria-label={`${c.label} amount`}
                  value={Number.isFinite(c.amount) ? c.amount : ''}
                  onChange={(e) => setCost(c.id, { amount: e.target.value === '' ? NaN : Number(e.target.value) })}
                />
              </div>
              <button type="button" className="icon-btn" aria-label={`Remove ${c.label}`} onClick={() => setCosts((cs) => cs.filter((x) => x.id !== c.id))}>
                <XIcon />
              </button>
            </div>
          ))}
          <div className="row">
            <button type="button" className="link-btn" onClick={() => setCosts((cs) => [...cs, { id: uid(), label: '', amount: NaN }])}>
              ＋ Add cost
            </button>
            {costsDirty && (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                style={{ height: 36 }}
                onClick={() => {
                  updateCosts(
                    job.id,
                    costs.filter((c) => c.label.trim() || Number.isFinite(c.amount)).map((c) => ({ ...c, amount: Number.isFinite(c.amount) ? c.amount : 0 })),
                  );
                  toast('Costs saved');
                }}
              >
                Save costs
              </button>
            )}
          </div>
        </section>

        <section className="card" style={{ background: 'var(--navy)', borderColor: 'var(--navy)', color: '#fff' }}>
          <div className="line text-md">
            <span style={{ color: 'var(--navy-text)' }}>Revenue</span>
            <span className="semibold">{money(revenue)}</span>
          </div>
          <div className="line text-md">
            <span style={{ color: 'var(--navy-text)' }}>Costs</span>
            <span className="semibold">−{money(costTotal)}</span>
          </div>
          <div className="divider" style={{ background: 'var(--navy-pill)' }} />
          <div className="row">
            <div className="stack" style={{ gap: 2 }}>
              <span className="text-base semibold">Net profit</span>
              <span className="text-xs" style={{ color: 'var(--navy-text)' }}>
                {margin.toFixed(1)}% margin
              </span>
            </div>
            <span style={{ fontSize: 28, fontWeight: 700 }}>{money(profit)}</span>
          </div>
        </section>

        <section className="card" style={{ gap: 10 }}>
          <h2 className="card-title">Quote &amp; job timeline</h2>
          {timeline.map((e) => (
            <div key={e.id} className="row row--start">
              <div className="timeline-event">
                <span className={`dot${e.type === 'payment_received' || e.type === 'quote_accepted' ? ' dot--success' : ''}`} />
                <div className="stack" style={{ gap: 1 }}>
                  <span className="text-md semibold">{ACTIVITY_LABEL[e.type](e)}</span>
                  <span className="text-xs secondary">{shortDate(e.at)}</span>
                </div>
              </div>
              {e.amount !== undefined && <span className="text-base semibold">{money(e.amount)}</span>}
            </div>
          ))}
        </section>

        {job.customerPhotos.length > 0 && (
          <section className="stack-8">
            <div className="row">
              <h2 className="text-base semibold">Original customer photos</h2>
              <span className="text-xs secondary">{job.customerPhotos.length} photos</span>
            </div>
            <PhotoStrip photos={job.customerPhotos} height={70} />
          </section>
        )}
      </div>
    </>
  );
}
