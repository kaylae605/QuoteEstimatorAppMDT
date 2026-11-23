import type { ActivityEvent, ActivityType, Job, JobStatus } from '../../types';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { useToast } from '../../components/ui';
import { money, moneyWhole, shortDate, time } from '../../lib/format';
import { agreedLineItems, agreedTotal, amountDue, isPaid, latestAccepted, latestSentQuote, paidTotal } from '../../lib/jobs';
import { CustomerFrame } from './CustomerFrame';
import { resolveCustomerPhoto } from './photos';

const STEPS = ['Photos', 'Quote', 'Confirmed', 'Complete'];

function stepIndex(status: JobStatus) {
  if (status === 'quote_sent') return 1;
  if (status === 'approved') return 2;
  if (status === 'completed') return 3;
  return 0;
}

function findEvent(activity: ActivityEvent[], jobId: number, type: ActivityType) {
  return [...activity].reverse().find((e) => e.jobId === jobId && e.type === type);
}

const stamp = (iso: string) => `${shortDate(iso)} · ${time(iso)}`;
const compact = (n: number) => (Number.isInteger(n) ? moneyWhole(n) : money(n));
const street = (address: string) => address.split(',')[0]?.trim() || address;

interface Update {
  title: string;
  detail: string;
  done: boolean;
}

function buildUpdates(job: Job, activity: ActivityEvent[], business: string): { items: Update[]; updatedAt?: string } {
  const photosAt = findEvent(activity, job.id, 'photos_received')?.at;
  const sent = latestSentQuote(job);
  const accepted = latestAccepted(job);

  if (job.status === 'needs_quote') {
    return {
      updatedAt: photosAt,
      items: [
        { title: 'Photos received', detail: photosAt ? stamp(photosAt) : 'Received', done: true },
        { title: 'Contractor reviewing', detail: 'Your quote is being prepared', done: true },
        { title: 'Quote ready', detail: "We'll update this link when it's ready", done: false },
      ],
    };
  }

  if (job.status === 'quote_sent' && sent) {
    return {
      updatedAt: sent.createdAt,
      items: [
        { title: 'Photos received', detail: photosAt ? stamp(photosAt) : 'Received', done: true },
        { title: `Quote sent · ${money(sent.total)}`, detail: stamp(sent.createdAt), done: true },
        { title: 'Your approval', detail: 'Accept below to confirm the job', done: false },
      ],
    };
  }

  if (job.status === 'approved' && accepted) {
    return {
      updatedAt: accepted.createdAt,
      items: [
        { title: `Quote accepted · ${money(accepted.total)}`, detail: stamp(accepted.createdAt), done: true },
        {
          title: job.startDate ? `Visit planned for ${shortDate(job.startDate)}` : 'Visit to be scheduled',
          detail: 'Arrival time to be confirmed',
          done: true,
        },
        { title: 'Job completed', detail: 'Your contractor will update this page', done: false },
      ],
    };
  }

  const payment = job.payments.at(-1);
  const paid = isPaid(job);
  return {
    updatedAt: payment?.receivedAt ?? job.completedAt,
    items: [
      {
        title: `Quote accepted · ${money(accepted?.total ?? agreedTotal(job))}`,
        detail: accepted ? shortDate(accepted.createdAt) : 'Accepted',
        done: true,
      },
      {
        title: 'Job completed',
        detail: job.completedAt ? `${shortDate(job.completedAt)} · ${business}` : business,
        done: true,
      },
      payment
        ? {
            title: `Payment recorded · ${money(payment.amount)}`,
            detail: `${shortDate(payment.receivedAt)} · ${paid ? 'Paid in full' : payment.method}`,
            done: true,
          }
        : { title: 'Payment', detail: 'Your contractor will record it on this page', done: false },
    ],
  };
}

export function StatusPage({ job }: { job: Job }) {
  const { state, simulateCustomerApproval } = useStore();
  const toast = useToast();
  const business = state.profile.businessName;
  const step = stepIndex(job.status);
  const sent = latestSentQuote(job);
  const { items, updatedAt } = buildUpdates(job, state.activity, business);

  const accept = () => {
    simulateCustomerApproval(job.id);
    toast('Quote accepted');
  };

  return (
    <CustomerFrame>
      <PageHeader title="Job status" subtitle={`Job #${job.id} · ${job.title}`} back="/c" />
      <div className="page-body cust-status">
        <section className="cust-status__hero">
          <p className="cust-private">PRIVATE LINK · NO ACCOUNT NEEDED</p>
          <h2 className="cust-hero">{headline(job)}</h2>
          <p className="text-base secondary">{subhead(job, business)}</p>
          <div className="cust-steps" aria-label="Job progress">
            {STEPS.map((label, i) => (
              <div className="cust-step" key={label}>
                <div className={`cust-step__bar${i <= step ? ' is-on' : ''}`} />
                <span className={i === step ? 'is-current' : ''}>{label}</span>
              </div>
            ))}
          </div>
        </section>

        <Details job={job} business={business} />

        <section className="cust-updates">
          <h3 className="section-title">Job updates</h3>
          {items.map((item, i) => (
            <div className="cust-update" key={item.title}>
              <span className={`cust-update__n${item.done ? ' is-done' : ''}`}>{i + 1}</span>
              <div>
                <p className="cust-update__title">{item.title}</p>
                <p className="cust-update__detail">{item.detail}</p>
              </div>
            </div>
          ))}
          {updatedAt && <p className="cust-updated">Updated {stamp(updatedAt)}</p>}
        </section>

        <div className="cust-actions">
          {job.status === 'quote_sent' && sent && (
            <button type="button" className="cust-btn cust-btn--accent" onClick={accept}>
              Accept quote · {money(sent.total)}
            </button>
          )}
          <p className="cust-fine">
            {job.status === 'quote_sent' ? (
              'Accepting confirms this job at the quoted total.'
            ) : (
              <>
                Reopen the same private link for the latest status.
                <br />
                Anyone with the link can view this job. Keep it private.
              </>
            )}
          </p>
        </div>
      </div>
    </CustomerFrame>
  );
}

function headline(job: Job) {
  switch (job.status) {
    case 'needs_quote':
      return 'Your photos are in review';
    case 'quote_sent':
      return 'Your quote is ready';
    case 'approved':
      return 'Your job is confirmed';
    case 'completed':
      return 'Your job is complete';
    default:
      return 'Job status';
  }
}

function subhead(job: Job, business: string) {
  switch (job.status) {
    case 'needs_quote':
      return `${business} is preparing your quote. No action needed from you.`;
    case 'quote_sent':
      return `Reviewed and sent by ${business}. Review the total before confirming.`;
    case 'approved':
      return `${business} has your approval. Return here for the latest job updates.`;
    case 'completed':
      return isPaid(job)
        ? `${business} marked this job complete. Your payment has been recorded.`
        : `${business} marked this job complete.`;
    default:
      return '';
  }
}

function Details({ job, business }: { job: Job; business: string }) {
  if (job.status === 'needs_quote') {
    const count = job.customerPhotos.length;
    return (
      <section className="cust-panel">
        <p className="cust-panel__eyebrow">CONTRACTOR REVIEWING</p>
        <p className="cust-title">Quote expected in 1–2 hours</p>
        <p className="text-md secondary">Based on your {count} submitted photo{count === 1 ? '' : 's'}.</p>
        {count > 0 && (
          <div className="cust-thumbs">
            {job.customerPhotos.slice(0, 3).map((src, i) => (
              <img key={i} src={resolveCustomerPhoto(src, i)} alt="" />
            ))}
            <div className="cust-thumbs__who">
              <p>{business}</p>
              <p>Review in progress</p>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (job.status === 'quote_sent') {
    const quote = latestSentQuote(job);
    if (!quote) return null;
    return (
      <section className="cust-panel">
        <p className="cust-panel__eyebrow">READY FOR YOUR REVIEW</p>
        <p className="cust-amount">{money(quote.total)}</p>
        <div className="cust-lines">
          {quote.lineItems.map((item) => (
            <div className="cust-line" key={item.id}>
              <span>{item.label}</span>
              <span>{money(item.amount)}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (job.status === 'approved') {
    return (
      <section className="cust-panel">
        <p className="cust-panel__eyebrow">QUOTE ACCEPTED</p>
        <p className="cust-title-xl">{job.startDate ? shortDate(job.startDate) : 'To be scheduled'}</p>
        <p className="text-base medium">Arrival time to be confirmed</p>
        <p className="text-md secondary">
          {street(job.customer.address)} · {business}
        </p>
        <p className="cust-good">Accepted quote: {money(agreedTotal(job))}</p>
      </section>
    );
  }

  const lines = agreedLineItems(job);
  return (
    <section className="cust-panel">
      <p className={`cust-panel__eyebrow${paidEyebrow(job) ? ' is-good' : ''}`}>{paidEyebrow(job) ? 'COMPLETED & PAID' : 'COMPLETED'}</p>
      <p className="cust-title-xl">{paidEyebrow(job) ? `${money(paidTotal(job))} paid` : `${money(amountDue(job))} due`}</p>
      <p className="text-md secondary">
        {job.completedAt ? `Completed ${shortDate(job.completedAt)} · ` : ''}
        {street(job.customer.address)}
      </p>
      {lines.length > 0 && <p className="cust-summary">{lines.map((item) => `${item.label} ${compact(item.amount)}`).join('  ·  ')}</p>}
      <p className={amountDue(job) === 0 ? 'cust-good' : 'cust-due'}>Balance due: {money(amountDue(job))}</p>
    </section>
  );
}

function paidEyebrow(job: Job) {
  return isPaid(job);
}
