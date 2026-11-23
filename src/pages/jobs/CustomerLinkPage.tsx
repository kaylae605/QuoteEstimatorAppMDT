import { useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { JobNotFound, useJobFromParams } from '../../data/useJob';
import { PageHeader } from '../../components/Layout';
import { useToast } from '../../components/ui';
import { firstName } from '../../lib/format';
import { customerLink } from '../../lib/jobs';

export function CustomerLinkPage() {
  const job = useJobFromParams();
  const { simulateCustomerPhotos } = useStore();
  const navigate = useNavigate();
  const toast = useToast();
  if (!job) return <JobNotFound />;

  const link = customerLink(job);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied');
    } catch {
      toast(`Link: ${link}`);
    }
  };

  const share = async () => {
    const text = `Hi ${firstName(job.customer.name)}, please upload photos for your ${job.title.toLowerCase()} quote here: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        /* user cancelled */
      }
    } else {
      window.location.href = `sms:${job.customer.phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(text)}`;
    }
  };

  const waiting = job.status === 'awaiting_photos';

  return (
    <>
      <PageHeader title="Customer Link" subtitle={`Job #${job.id} · ${job.title}`} back="/jobs" />
      <div className="page-body page-body--loose">
        <section className="card" style={{ padding: 21, gap: 16 }}>
          <div className="stack" style={{ gap: 8 }}>
            <h2 style={{ fontSize: 26, fontWeight: 700 }}>Customer Link</h2>
            <p className="text-base secondary">
              Send this link to {job.customer.name} so they can upload photos of the job and view their quote.
            </p>
          </div>
          <div className="customer-link" title={link}>
            <span className="customer-link__url">{link}</span>
          </div>
          <div className="grid-2">
            <button type="button" className="btn btn--outline" onClick={copy}>
              Copy link
            </button>
            <button type="button" className="btn btn--outline" onClick={share}>
              Text to customer
            </button>
          </div>
        </section>

        {waiting ? (
          <>
            <div className="banner banner--brand">
              <strong>Waiting for photos</strong>
              <span>Once {firstName(job.customer.name)} uploads photos through this link, an AI estimate will be ready for you to review.</span>
            </div>
            <div className="banner banner--demo">
              <span className="text-sm">
                <strong>Demo only:</strong> the customer site isn't built yet, so this link is a placeholder. Simulate {firstName(job.customer.name)} uploading photos:
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  simulateCustomerPhotos(job.id);
                  toast('Photos received · AI estimate ready');
                  navigate(`/jobs/${job.id}/review`);
                }}
              >
                Simulate customer photos
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="btn btn--primary" onClick={() => navigate(`/jobs/${job.id}/review`)}>
            Review Quote
          </button>
        )}
        <button type="button" className="btn btn--outline" onClick={() => navigate('/jobs')}>
          Back to jobs
        </button>
      </div>
    </>
  );
}
