import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../../data/store';
import { CustomerFrame, rememberCustomerCode } from './CustomerFrame';
import { StatusPage } from './StatusPage';
import { UploadPage } from './UploadPage';

/** The page a customer lands on from the link their contractor sent. */
export function CustomerJobPage() {
  const { code } = useParams();
  const { state } = useStore();
  const job = state.jobs.find((j) => j.code === code);

  useEffect(() => {
    const previous = document.title;
    document.title = job ? `Job #${job.id} · ${job.title}` : 'Track your job';
    if (job) rememberCustomerCode(job.code);
    return () => {
      document.title = previous;
    };
  }, [job]);

  if (!job) {
    return (
      <CustomerFrame>
        <div className="page-body" style={{ gap: 16, paddingTop: 28 }}>
          <h1 className="cust-hero">Link not found</h1>
          <p className="text-base secondary">This tracking link doesn't match a job. Check the code and try again.</p>
          <Link className="cust-btn cust-btn--accent" to="/c">
            Enter a tracking code
          </Link>
        </div>
      </CustomerFrame>
    );
  }

  if (job.status === 'awaiting_photos') return <UploadPage job={job} />;
  return <StatusPage job={job} />;
}
