import { Link, useParams } from 'react-router-dom';
import { useStore } from './store';
import { PageHeader } from '../components/Layout';
import { Empty } from '../components/ui';

/** Reads :jobId from the URL and returns the matching job (or undefined). */
export function useJobFromParams() {
  const { jobId } = useParams();
  const { getJob } = useStore();
  return getJob(Number(jobId));
}

export function JobNotFound() {
  return (
    <>
      <PageHeader title="Job not found" back="/jobs" />
      <Empty>
        This job doesn't exist or was removed. <Link to="/jobs" className="brand semibold">Back to jobs</Link>
      </Empty>
    </>
  );
}
