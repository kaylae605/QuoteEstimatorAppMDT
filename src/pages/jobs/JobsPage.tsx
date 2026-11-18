import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Empty, Pill } from '../../components/ui';
import { agreedTotal, amountDue, checklistProgress, paidTotal, statusPill } from '../../lib/jobs';
import { monthKey, monthName, moneyWhole, shortDate, toDate } from '../../lib/format';
import { getPlan } from '../../lib/plans';
import type { Job } from '../../types';

export function JobsPage() {
  const { state } = useStore();
  const navigate = useNavigate();
  const ongoing = state.jobs.filter((j) => j.status !== 'completed').sort((a, b) => b.id - a.id);

  // Each AI estimate generated this month uses one quote from the plan allowance.
  const thisMonth = monthKey(new Date());
  const used = state.activity.filter((e) => e.type === 'ai_estimate' && monthKey(e.at) === thisMonth).length;
  const plan = getPlan(state.profile.planId);
  const remaining = plan.monthlyQuotes === null ? null : Math.max(0, plan.monthlyQuotes - used);

  return (
    <>
      <PageHeader title="Jobs" subtitle="Manage your work in one place" />
      <div className="page-body">
        <div className="stack">
          <button
            type="button"
            className="btn btn--primary"
            style={{ height: 44, borderRadius: 10 }}
            onClick={() => navigate('/jobs/new')}
            disabled={remaining === 0}
          >
            + Create a job
          </button>
          <Link to="/account/plan" className="text-xs semibold brand" style={{ lineHeight: '20px' }}>
            {remaining === null
              ? `Unlimited quotes on the ${plan.name} plan`
              : remaining === 0
                ? `You've used all your quotes for ${monthName(thisMonth)} · Upgrade plan`
                : `*You have ${remaining} quotes remaining for ${monthName(thisMonth)}`}
          </Link>
        </div>

        <div className="row" style={{ minHeight: 32 }}>
          <h2 className="section-title">Ongoing Jobs</h2>
          <span className="text-sm medium secondary">{ongoing.length} active</span>
        </div>

        {ongoing.length === 0 && <Empty>No ongoing jobs. Create one to get started.</Empty>}
        {ongoing.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </>
  );
}

function JobCard({ job }: { job: Job }) {
  const navigate = useNavigate();
  const pill = statusPill(job);
  const { done, total } = checklistProgress(job);
  const hasQuote = job.status === 'quote_sent' || job.status === 'approved';
  const starts = job.startDate && toDate(job.startDate) > new Date() ? `Starts ${shortDate(job.startDate)} · ` : '';

  let money = 'No quote yet';
  let due: string | null = null;
  if (job.status === 'needs_quote' && job.aiEstimate) money = `AI estimate ${moneyWhole(job.aiEstimate.total)}`;
  if (hasQuote) {
    money = `Quote ${moneyWhole(agreedTotal(job))} · Paid ${moneyWhole(paidTotal(job))}`;
    due = `${moneyWhole(amountDue(job))} due`;
  }

  let progress = `${starts}${done} of ${total} tasks complete`;
  if (job.status === 'awaiting_photos') progress = `Waiting for customer photos`;
  if (job.status === 'needs_quote') progress = `${job.customerPhotos.length} photos received · Review needed`;

  return (
    <article className="card card--tight">
      <div className="row row--start">
        <span className="text-xs medium secondary">
          #{job.id} · {job.category}
        </span>
        <Pill tone={pill.tone}>{pill.label}</Pill>
      </div>
      <div className="stack" style={{ gap: 3 }}>
        <h3 className="section-title">{job.title}</h3>
        <p className="text-sm secondary">
          {job.customer.name}
        </p>
      </div>
      <div className="row text-xs">
        <span className="medium secondary">{money}</span>
        {due && <span className="semibold nowrap">{due}</span>}
      </div>
      <div className="row text-xs">
        <span className="secondary truncate">{progress}</span>
        <Link to={`/jobs/${job.id}/progress`} className="semibold brand nowrap">
          View job
        </Link>
      </div>
      <div className="grid-2" style={{ gap: 6 }}>
        <button type="button" className="btn btn--soft" onClick={() => navigate(job.status === 'awaiting_photos' ? `/jobs/${job.id}/link` : `/jobs/${job.id}/review`)}>
          {job.status === 'awaiting_photos' ? 'Share link' : 'Review Quote'}
        </button>
        <button type="button" className="btn btn--soft" onClick={() => navigate(`/jobs/${job.id}/progress`)}>
          Progress
        </button>
      </div>
    </article>
  );
}
