import { JobNotFound, useJobFromParams } from '../../data/useJob';
import { PageHeader } from '../../components/Layout';
import { Empty, Pill } from '../../components/ui';
import { money, shortDate } from '../../lib/format';
import type { Tone } from '../../lib/jobs';
import type { QuoteVersion } from '../../types';

const META: Record<QuoteVersion['kind'], { title: string; pill: string; tone: Tone }> = {
  ai_draft: { title: 'Initial quote', pill: 'AI draft', tone: 'navy' },
  sent: { title: 'Quote sent', pill: 'Sent', tone: 'brand' },
  adjustment: { title: 'Revised quote', pill: 'Adjustment', tone: 'brand' },
  accepted: { title: 'Quote accepted', pill: 'Accepted', tone: 'success' },
};

export function QuoteHistoryPage() {
  const job = useJobFromParams();
  if (!job) return <JobNotFound />;
  const versions = [...job.quotes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const describe = (q: QuoteVersion) => {
    switch (q.kind) {
      case 'ai_draft':
        return { sub: `${shortDate(q.createdAt)} · Created by AI`, right: 'Starting estimate' };
      case 'sent':
        return { sub: `${job.customer.name} · ${shortDate(q.createdAt)}`, right: `Shared with ${job.customer.name}` };
      case 'adjustment':
        return {
          sub: `${job.customer.name} · ${shortDate(q.createdAt)}${q.reason ? ` · ${q.reason}` : ''}`,
          right: q.previousTotal !== undefined ? `Revised from ${money(q.previousTotal)}` : 'Revised',
        };
      case 'accepted':
        return { sub: `${job.customer.name} · ${shortDate(q.createdAt)}`, right: `Approved by ${job.customer.name.split(' ')[0]}` };
    }
  };

  return (
    <>
      <PageHeader title="Quote History" subtitle={`Job #${job.id} · ${job.title}`} back={true} />
      <div className="page-body">
        <div className="row">
          <h2 className="text-base semibold">All versions</h2>
          <span className="text-sm secondary">
            {job.customer.name} · {shortDate(job.createdAt)}
          </span>
        </div>
        {versions.length === 0 && <Empty>No quotes yet. The AI estimate appears once the customer uploads photos.</Empty>}
        {versions.map((q) => {
          const m = META[q.kind];
          const d = describe(q);
          return (
            <article key={q.id} className="card card--tight" style={{ padding: 13, gap: 6 }}>
              <div className="row">
                <span className="text-base semibold">
                  {m.title} · v{q.version}
                </span>
                <span className="semibold" style={{ fontSize: 15 }}>
                  {money(q.total)}
                </span>
              </div>
              <span className="text-sm secondary">{d.sub}</span>
              {q.note && q.kind !== 'accepted' && <p className="text-sm">“{q.note}”</p>}
              <div className="row" style={{ marginTop: 2 }}>
                <Pill tone={m.tone}>{m.pill}</Pill>
                <span className="text-xs secondary">{d.right}</span>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
