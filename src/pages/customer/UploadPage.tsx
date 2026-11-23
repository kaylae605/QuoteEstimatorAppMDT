import { useRef, useState } from 'react';
import type { Job } from '../../types';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { useToast } from '../../components/ui';
import { fileToResizedDataUrl } from '../../lib/image';
import cameraIcon from '../../assets/customer/camera.svg';
import uploadIcon from '../../assets/customer/upload.svg';
import { CustomerFrame } from './CustomerFrame';
import { photoLabel } from './photos';

export function UploadPage({ job }: { job: Job }) {
  const { state, submitCustomerPhotos } = useStore();
  const toast = useToast();
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try {
      const next: string[] = [];
      for (const file of Array.from(list)) {
        if (!file.type.startsWith('image/')) continue;
        next.push(await fileToResizedDataUrl(file));
      }
      if (next.length === 0) toast('Choose a photo to add');
      else setPhotos((current) => [...current, ...next]);
    } catch {
      toast('Could not read that photo');
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    if (photos.length === 0) return;
    submitCustomerPhotos(job.id, photos, note);
    toast(`Photos sent to ${state.profile.businessName}`);
  };

  const countLabel = photos.length === 1 ? '1 photo' : `${photos.length} photos`;

  return (
    <CustomerFrame>
      <PageHeader title="Job Images" subtitle={`Job #${job.id} · ${job.title}`} back="/c" />
      <div className="page-body">
        <div className="stack" style={{ gap: 4 }}>
          <h2 className="cust-hero">Add job site photos</h2>
          <p className="text-base secondary">
            Share a wide view, the problem, and a close-up so your contractor can see what needs fixing.
          </p>
        </div>

        <div className="cust-connected">
          <div className="row">
            <p className="text-base semibold">Sending to {state.profile.businessName}</p>
            <span className="cust-check" aria-hidden="true">
              ✓
            </span>
          </div>
          <p className="text-sm secondary">
            Job #{job.id} · Customer code {job.code}
          </p>
        </div>

        <div className="cust-photo-actions">
          <button type="button" className="cust-btn cust-btn--fill cust-btn--split" onClick={() => cameraRef.current?.click()} disabled={busy}>
            <img src={cameraIcon} alt="" />
            Take a photo
          </button>
          <button type="button" className="cust-btn cust-btn--ghost cust-btn--split" onClick={() => libraryRef.current?.click()} disabled={busy}>
            <img src={uploadIcon} alt="" />
            Upload photos
          </button>
          <input
            ref={cameraRef}
            className="cust-file"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={libraryRef}
            className="cust-file"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {photos.length > 0 && (
          <section className="stack-8">
            <div className="row">
              <h3 className="section-title">Your photos</h3>
              <p className="cust-ready">{countLabel} · Ready to send</p>
            </div>
            <div className="cust-photo-grid">
              {photos.map((src, i) => {
                const label = photoLabel(i);
                return (
                  <figure className="cust-shot" key={`${i}-${src.slice(-12)}`}>
                    <div className="cust-shot__frame">
                      <img src={src} alt={label} />
                      <button
                        type="button"
                        className="cust-shot__remove"
                        aria-label={`Remove ${label}`}
                        onClick={() => setPhotos((current) => current.filter((_, index) => index !== i))}
                      >
                        ×
                      </button>
                    </div>
                    <figcaption>{label}</figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        )}

        <label className="cust-note-field">
          <span>What's happening? (optional)</span>
          <textarea
            className="textarea cust-problem"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Water is leaking from the pipe under my sink when I run the faucet."
          />
        </label>

        <div className="cust-callout">
          AI helps prepare an estimate. Your contractor reviews and finalizes it before sending it to you.
        </div>
      </div>
      <div className="cust-footer">
        <button type="button" className="cust-btn cust-btn--fill" onClick={send} disabled={photos.length === 0 || busy}>
          {photos.length === 0 ? 'Send photos to contractor' : `Send ${countLabel} to contractor`}
        </button>
      </div>
    </CustomerFrame>
  );
}
