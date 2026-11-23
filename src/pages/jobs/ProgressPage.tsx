import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { JobNotFound, useJobFromParams } from '../../data/useJob';
import { PageHeader } from '../../components/Layout';
import { CheckIcon, XIcon } from '../../components/Icons';
import { PhotoView, useToast } from '../../components/ui';
import { firstName, money, uid } from '../../lib/format';
import { agreedTotal, latestSentQuote, paidTotal } from '../../lib/jobs';
import { fileToResizedDataUrl } from '../../lib/image';
import type { ChecklistItem } from '../../types';

export function ProgressPage() {
  const job = useJobFromParams();
  const store = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ChecklistItem[]>([]);
  const [note, setNote] = useState('');

  if (!job) return <JobNotFound />;
  if (job.status === 'completed') return <Navigate to={`/history/completed/${job.id}`} replace />;

  const name = firstName(job.customer.name);
  const hasQuote = job.status === 'quote_sent' || job.status === 'approved';
  const canComplete = job.status === 'approved';
  const allDone = job.checklist.every((c) => c.done);
  const lastSent = latestSentQuote(job);

  const startEdit = () => {
    setDraft(job.checklist.map((c) => ({ ...c })));
    setEditing(true);
  };
  const saveEdit = () => {
    store.setChecklist(
      job.id,
      draft.filter((c) => c.label.trim()).map((c) => ({ ...c, label: c.label.trim() })),
    );
    setEditing(false);
  };

  const onPhoto = async (file?: File) => {
    if (!file) return;
    try {
      store.addCompletionPhoto(job.id, await fileToResizedDataUrl(file));
    } catch {
      toast('Could not read that image');
    }
  };

  const complete = () => {
    if (!allDone && !window.confirm('Some checklist items are not checked off. Mark the job complete anyway?')) return;
    store.completeJob(job.id, note.trim() || undefined);
    toast(`Job marked complete · ${name} has been notified`);
    navigate(`/history/completed/${job.id}`);
  };

  return (
    <>
      <PageHeader title="Progress" subtitle={`Job #${job.id} · ${job.title}`} back="/jobs" />
      <div className="page-body page-body--loose" style={{ paddingTop: 8 }}>
        <section className="card">
          <div className="row row--start">
            <div className="stack" style={{ gap: 12, minWidth: 0 }}>
              <span className="text-xs medium muted">
                {job.status === 'approved' ? 'Current agreed price' : hasQuote ? 'Quote sent · awaiting approval' : 'AI estimate'}
              </span>
              <span className="amount-xl">{money(agreedTotal(job))}</span>
              {paidTotal(job) > 0 && <span className="text-xs secondary">{money(paidTotal(job))} paid so far</span>}
            </div>
            <div className="stack" style={{ gap: 10, alignItems: 'flex-end', flex: 'none' }}>
              <Link to={`/jobs/${job.id}/quotes`} className="text-xs semibold brand">
                View quote history
              </Link>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                style={{ width: 120 }}
                onClick={() => navigate(job.status === 'awaiting_photos' ? `/jobs/${job.id}/link` : `/jobs/${job.id}/review`)}
              >
                {hasQuote ? 'Adjust Quote' : job.status === 'needs_quote' ? 'Review Quote' : 'Share link'}
              </button>
            </div>
          </div>
        </section>

        {job.status === 'quote_sent' && lastSent && (
          <div className="banner banner--brand">
            <span>
              Waiting for {name} to approve {lastSent.kind === 'adjustment' ? `adjustment v${lastSent.version}` : 'the quote'} ({money(lastSent.total)}).
            </span>
            <div className="banner banner--demo" style={{ padding: 10 }}>
              <span className="text-sm">
                <strong>Demo only:</strong> simulate {name} approving on the customer side.
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  store.simulateCustomerApproval(job.id);
                  toast(`${name} approved ${money(lastSent.total)}`);
                }}
              >
                Simulate approval
              </button>
            </div>
          </div>
        )}

        <section className="card">
          <div className="row">
            <h2 className="card-title">Completion checklist</h2>
            <button type="button" className="link-btn link-btn--sm" onClick={editing ? saveEdit : startEdit}>
              {editing ? 'Save' : 'Edit'}
            </button>
          </div>

          {editing ? (
            <div className="stack-8">
              {draft.map((c) => (
                <div key={c.id} className="row" style={{ gap: 8 }}>
                  <input
                    className="input"
                    style={{ padding: '9px 10px', fontSize: 14 }}
                    value={c.label}
                    aria-label="Checklist item"
                    onChange={(e) => setDraft((d) => d.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)))}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${c.label}`}
                    onClick={() => setDraft((d) => d.filter((x) => x.id !== c.id))}
                  >
                    <XIcon />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="link-btn"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setDraft((d) => [...d, { id: uid(), label: '', done: false }])}
              >
                ＋ Add task
              </button>
            </div>
          ) : (
            job.checklist.map((c) => (
              <button
                key={c.id}
                type="button"
                className="check-row"
                role="checkbox"
                aria-checked={c.done}
                onClick={() => store.toggleChecklistItem(job.id, c.id)}
              >
                <span className={`checkbox${c.done ? ' checked' : ''}`}>{c.done && <CheckIcon />}</span>
                {c.label}
              </button>
            ))
          )}

          <div className="photo-strip" style={{ gap: 10, flexWrap: 'wrap' }}>
            {job.completionPhotos.length === 0 && (
              <>
                <div className="photo-tile">Before</div>
                <div className="photo-tile">After</div>
              </>
            )}
            {job.completionPhotos.map((p, i) => (
              <div key={i} className="photo-tile">
                <PhotoView src={p} />
                <button type="button" className="photo-tile__remove" aria-label="Remove photo" onClick={() => store.removeCompletionPhoto(job.id, i)}>
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="photo-tile photo-tile--add" aria-label="Add photo" onClick={() => fileRef.current?.click()}>
              ＋
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void onPhoto(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Customer confirmation</h2>
          <p className="text-md muted">
            After you mark this job complete, {name} gets a notification to approve completion and final payment.
          </p>
          <input
            className="input input--muted"
            style={{ borderRadius: 12 }}
            placeholder="Add a completion note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </section>

        <button type="button" className="btn btn--primary" disabled={!canComplete} onClick={complete}>
          Mark Job Complete
        </button>
        {!canComplete && (
          <p className="text-sm muted center" style={{ marginTop: -6 }}>
            The customer needs to approve a quote before the job can be completed.
          </p>
        )}
      </div>
    </>
  );
}
