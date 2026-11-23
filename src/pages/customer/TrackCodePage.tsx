import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { CustomerFrame, lastCustomerCode } from './CustomerFrame';

function parseCode(raw: string) {
  const trimmed = raw.trim();
  const fromUrl = trimmed.match(/\/c\/([^/?#\s]+)/i);
  if (fromUrl) return decodeURIComponent(fromUrl[1]);
  return trimmed;
}

export function TrackCodePage() {
  const { state } = useStore();
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const previous = document.title;
    document.title = 'Track your job';
    return () => {
      document.title = previous;
    };
  }, []);

  const last = lastCustomerCode();
  const returnJob = last ? state.jobs.find((j) => j.code === last) : undefined;
  const backToPhotos = returnJob?.status === 'awaiting_photos';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = parseCode(value);
    const job = state.jobs.find((j) => j.code.toLowerCase() === code.toLowerCase());
    if (!job) {
      setError("That code doesn't match a job. Check it and try again.");
      return;
    }
    navigate(`/c/${job.code}`);
  };

  return (
    <CustomerFrame>
      <div className="cust-track">
        <h1 className="cust-kicker">Job tracking</h1>
        <div className="stack" style={{ gap: 12 }}>
          <h2 className="cust-hero">Track your job</h2>
          <p className="text-base secondary">
            Paste the tracking link your contractor shared with you to see the latest job status.
          </p>
        </div>
        <form className="card" onSubmit={submit}>
          <p className="cust-code-label">JOB TRACKING CODE</p>
          <input
            className="input cust-code-input"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError('');
            }}
            placeholder="Paste your contractor's code"
            aria-label="Job tracking code"
            autoComplete="off"
            spellCheck={false}
          />
          <p className="text-sm secondary">Sent to you by text, email, or another message.</p>
          {error && <p className="field__error">{error}</p>}
          <button type="submit" className="cust-btn cust-btn--accent" disabled={!value.trim()}>
            View job status
          </button>
          <p className="text-sm secondary center">No account or password needed.</p>
        </form>
        <div className="cust-help">
          <p>Don't have your code?</p>
          <p>Ask your contractor to send it to you outside the app. You can reuse it for future updates.</p>
        </div>
        <p className="text-sm secondary">
          Your link gives access to your job details.
          <br />
          Keep it private and only use a link you trust.
        </p>
      </div>
      {backToPhotos && (
        <div className="cust-track__back">
          <button type="button" className="cust-btn cust-btn--ghost cust-btn--short" onClick={() => navigate(`/c/${returnJob.code}`)}>
            Back to photo confirmation
          </button>
        </div>
      )}
    </CustomerFrame>
  );
}
