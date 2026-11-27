import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { JobNotFound, useJobFromParams } from '../../data/useJob';
import { PageHeader } from '../../components/Layout';
import { Pill, PhotoStrip, useToast } from '../../components/ui';
import { LineItemEditor, LineItemList, cleanItems, itemsValid } from '../../components/LineItems';
import { firstName, money, moneyDiff, moneyWhole, shortDate, time, uid } from '../../lib/format';
import { latestAccepted, latestSentQuote, statusPill, sumItems } from '../../lib/jobs';
import { fileToResizedDataUrl } from '../../lib/image';
import type { AdjustmentReason, Job, LineItem } from '../../types';

/**
 * "Review Quote" has two designs in Figma:
 *  - first generated: no quote sent yet → review the AI estimate and send it
 *  - adjustments: a quote was already sent → propose a new total with a reason
 */
export function ReviewQuotePage() {
  const job = useJobFromParams();
  if (!job) return <JobNotFound />;
  if (job.status === 'awaiting_photos') return <Navigate to={`/jobs/${job.id}/link`} replace />;
  if (job.status === 'completed') return <Navigate to={`/history/completed/${job.id}`} replace />;
  return job.status === 'needs_quote' ? <InitialQuoteReview job={job} /> : <QuoteAdjustment job={job} />;
}

const cloneItems = (items: LineItem[]) => items.map((li) => ({ ...li, id: uid(), isNew: undefined }));

/* ------------------------------------------------------------------ */
/* First generated quote                                               */
/* ------------------------------------------------------------------ */
function InitialQuoteReview({ job }: { job: Job }) {
  const { sendInitialQuote } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const ai = job.aiEstimate;
  const [items, setItems] = useState<LineItem[]>(() => cloneItems(ai?.lineItems ?? []));
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');

  const total = sumItems(items);
  const diff = ai ? total - ai.total : 0;
  const valid = itemsValid(cleanItems(items));

  const send = () => {
    sendInitialQuote(job.id, cleanItems(items), note.trim() || undefined);
    toast(`Quote sent to ${firstName(job.customer.name)}`);
    navigate('/jobs');
  };

  return (
    <>
      <PageHeader title="Review Quote" subtitle={`Job #${job.id} · ${job.title}`} back="/jobs" />
      <div className="page-body">
        <section className="card" style={{ gap: 8 }}>
          <div className="row">
            <h2 className="text-base semibold">Customer photos</h2>
            <Pill tone="success" round>
              {job.customerPhotos.length} received
            </Pill>
          </div>
          <PhotoStrip photos={job.customerPhotos} />
          <p className="text-xs muted">Photos received from customer · Tap to enlarge</p>
          {job.customerNote && <p className="text-sm secondary">{job.customerNote}</p>}
        </section>

        {ai && (
          <section className="card card--navy">
            <div className="row">
              <span className="text-xs semibold" style={{ color: 'var(--navy-label)' }}>
                AI ESTIMATE
              </span>
              <Pill tone="on-navy" round>
                Review needed
              </Pill>
            </div>
            <div className="row">
              <span className="amount-lg">{money(ai.total)}</span>
              <span className="text-xs" style={{ color: 'var(--navy-text)' }}>
                Based on {ai.photoCount} photos
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--navy-text)' }}>
              Suggested starting point. Confirm scope before sending.
            </p>
          </section>
        )}

        <section className="card">
          <div className="row">
            <h2 className="section-title">Line items</h2>
            <button type="button" className="link-btn" style={{ fontSize: 14, fontWeight: 500 }} onClick={() => setEditing((e) => !e)}>
              {editing ? 'Done' : 'Edit'}
            </button>
          </div>
          <div className="stack" style={{ gap: 9 }}>
            {editing ? <LineItemEditor items={items} onChange={setItems} /> : <LineItemList items={items} size={15} />}
          </div>
          <div className="divider" />
          <div className="row">
            <span className="section-title bold">New total</span>
            <span style={{ fontSize: 23, fontWeight: 700 }}>{money(total)}</span>
          </div>
          {ai && diff !== 0 && (
            <span className="text-xs medium brand">
              {moneyDiff(diff, false)} from AI estimate
            </span>
          )}
        </section>

        <input
          className="input input--muted"
          style={{ fontSize: 13, padding: '11px 10px', borderRadius: 8 }}
          placeholder="Add a note for the customer (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button type="button" className="btn btn--primary" disabled={!valid} onClick={send}>
          Send Initial Quote · {money(total)}
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Adjustment to an existing quote                                     */
/* ------------------------------------------------------------------ */
const REASONS: AdjustmentReason[] = ['Extra scope found', 'Material costs', 'Extra labor', 'Other'];

function QuoteAdjustment({ job }: { job: Job }) {
  const { state, sendAdjustment } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const accepted = latestAccepted(job);
  const lastSent = latestSentQuote(job);
  const current = accepted ?? lastSent;
  const pending = job.status === 'quote_sent';

  const [items, setItems] = useState<LineItem[]>(() => cloneItems(lastSent?.lineItems ?? []));
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState<AdjustmentReason | undefined>();
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const lineItemsRef = useRef<HTMLElement>(null);
  const [focusEditor, setFocusEditor] = useState(false);

  // Tapping the proposed total opens the line-item editor and jumps to the first amount.
  useEffect(() => {
    if (!focusEditor || !editing) return;
    setFocusEditor(false);
    lineItemsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    lineItemsRef.current?.querySelector<HTMLInputElement>('input[type="number"]')?.focus({ preventScroll: true });
  }, [focusEditor, editing]);
  const openEditor = () => {
    setEditing(true);
    setFocusEditor(true);
  };

  const cleaned = cleanItems(items);
  const total = sumItems(cleaned);
  const diff = total - (current?.total ?? 0);
  const canSend = itemsValid(cleaned) && diff !== 0 && !!reason;
  const pill = statusPill(job);
  const name = firstName(job.customer.name);

  const history = state.activity
    .filter((e) => e.jobId === job.id && ['quote_sent', 'quote_updated', 'quote_accepted'].includes(e.type))
    .sort((a, b) => a.at.localeCompare(b.at));

  const onPhoto = async (file?: File) => {
    if (!file) return;
    try {
      const url = await fileToResizedDataUrl(file);
      setPhotos((p) => [...p, url]);
    } catch {
      toast('Could not read that image');
    }
  };

  const send = () => {
    sendAdjustment(job.id, cleaned, reason, note.trim() || undefined, photos);
    toast(`Adjustment sent to ${name}`);
    navigate(`/jobs/${job.id}/progress`);
  };

  return (
    <>
      <PageHeader title="Review Quote" subtitle={`Job #${job.id} · ${job.title}`} back={true} />
      <div className="page-body page-body--loose" style={{ paddingTop: 8 }}>
        <section className="card">
          <div className="row">
            <span className="text-md muted truncate">
              {job.customer.name} · {job.customer.address.split(',')[0]}
            </span>
            <Pill tone={pill.tone} round>
              {pill.label}
            </Pill>
          </div>
          <h2 style={{ fontSize: 17, fontWeight: 600 }}>{job.title}</h2>
          <div className="divider" />
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="stack" style={{ gap: 2 }}>
              <span className="text-sm muted">AI estimate</span>
              <span className="amount-md muted">{job.aiEstimate ? moneyWhole(job.aiEstimate.total) : '—'}</span>
            </div>
            <div className="stack" style={{ gap: 2 }}>
              <span className="text-sm muted">{accepted ? 'Current approved quote' : 'Sent · awaiting approval'}</span>
              <span className="amount-md">{moneyWhole(current?.total ?? 0)}</span>
            </div>
          </div>
        </section>

        {pending && (
          <div className="banner banner--brand">
            v{lastSent?.version} ({money(lastSent?.total ?? 0)}) is still waiting on {name}. Sending a new adjustment will replace it.
          </div>
        )}

        <section className="card">
          <span className="text-md medium muted">Proposed new total</span>
          <button type="button" className="price-box price-box--button" onClick={openEditor} aria-label={`Proposed total ${moneyWhole(total)}. Edit line items`}>
            <span className="amount-lg" aria-live="polite">{moneyWhole(total)}</span>
            <span className="text-md semibold brand">{diff === 0 ? 'Tap to edit line items' : `${moneyDiff(diff)} vs. current`}</span>
          </button>
          <span className="text-md medium muted">Reason for adjustment</span>
          <div className="chips" role="radiogroup" aria-label="Reason for adjustment">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={reason === r}
                className={`chip${reason === r ? ' selected' : ''}`}
                onClick={() => setReason(r)}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="card" style={{ background: 'var(--bg)', borderRadius: 12, padding: '12px 14px', gap: 8 }}>
            <textarea
              className="textarea"
              style={{ border: 0, background: 'transparent', padding: 0, minHeight: 44, boxShadow: 'none', resize: 'none' }}
              placeholder={`Explain the change to ${name}…`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {photos.length > 0 && (
              <div className="photo-strip">
                {photos.map((p, i) => (
                  <div key={i} className="photo-tile" style={{ width: 64, height: 64 }}>
                    <img src={p} alt={`Attachment ${i + 1}`} />
                    <button
                      type="button"
                      className="photo-tile__remove"
                      aria-label="Remove photo"
                      onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => fileRef.current?.click()}>
              ＋ Attach photo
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

        <section className="card" ref={lineItemsRef}>
          <div className="row">
            <h2 className="card-title">Line items</h2>
            <button type="button" className="link-btn" onClick={() => setEditing((e) => !e)}>
              {editing ? 'Done' : 'Edit'}
            </button>
          </div>
          {editing ? <LineItemEditor items={items} onChange={setItems} markNew /> : <LineItemList items={cleaned} />}
          <div className="divider" />
          <div className="row bold">
            <span style={{ fontSize: 16 }}>New total</span>
            <span style={{ fontSize: 20 }}>{money(total)}</span>
          </div>
        </section>

        {history.length > 0 && (
          <section className="card">
            <h2 className="card-title">History</h2>
            {history.map((e) => {
              const customer = e.type === 'quote_accepted';
              const label =
                e.type === 'quote_sent'
                  ? `You sent quote · ${moneyWhole(e.amount ?? 0)}`
                  : e.type === 'quote_updated'
                    ? `You sent adjustment v${e.version} · ${moneyWhole(e.amount ?? 0)}`
                    : `${name} approved · ${moneyWhole(e.amount ?? 0)}`;
              return (
                <div key={e.id} className="timeline-event">
                  <span className={`dot${customer ? ' dot--success' : ''}`} />
                  <div className="stack" style={{ gap: 2 }}>
                    <span className="text-base medium">{label}</span>
                    <span className="text-sm muted">
                      {shortDate(e.at)} · {time(e.at)}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <div className="stack" style={{ gap: 12 }}>
          <button type="button" className="btn btn--primary" disabled={!canSend} onClick={send}>
            Send Quote Adjustment · {money(total)}
          </button>
          <p className="text-sm muted center">
            {!reason && diff !== 0
              ? 'Pick a reason for the adjustment to continue.'
              : `${name} will be notified and can approve, counter, or decline.`}
          </p>
        </div>
      </div>
    </>
  );
}
