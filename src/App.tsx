import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/Layout';
import { JobsPage } from './pages/jobs/JobsPage';
import { CreateJobPage } from './pages/jobs/CreateJobPage';
import { CustomerLinkPage } from './pages/jobs/CustomerLinkPage';
import { ReviewQuotePage } from './pages/jobs/ReviewQuotePage';
import { ProgressPage } from './pages/jobs/ProgressPage';
import { QuoteHistoryPage } from './pages/jobs/QuoteHistoryPage';
import { HistoryPage } from './pages/history/HistoryPage';
import { CompletedJobsPage } from './pages/history/CompletedJobsPage';
import { CompletedJobDetailsPage } from './pages/history/CompletedJobDetailsPage';
import { RecentActivityPage } from './pages/history/RecentActivityPage';
import { EarningsPage } from './pages/history/EarningsPage';
import { AccountPage } from './pages/account/AccountPage';
import { PlanPage } from './pages/account/PlanPage';
import { CustomerJobPage } from './pages/customer/CustomerJobPage';
import { TrackCodePage } from './pages/customer/TrackCodePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Customer link. Not part of the contractor tabs — opened only from the shared URL. */}
        <Route path="/c" element={<TrackCodePage />} />
        <Route path="/c/:code" element={<CustomerJobPage />} />

        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/jobs" replace />} />

          {/* Jobs tab */}
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/new" element={<CreateJobPage />} />
          <Route path="/jobs/:jobId/link" element={<CustomerLinkPage />} />
          <Route path="/jobs/:jobId/review" element={<ReviewQuotePage />} />
          <Route path="/jobs/:jobId/progress" element={<ProgressPage />} />
          <Route path="/jobs/:jobId/quotes" element={<QuoteHistoryPage />} />

          {/* History tab */}
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/completed" element={<CompletedJobsPage />} />
          <Route path="/history/completed/:jobId" element={<CompletedJobDetailsPage />} />
          <Route path="/history/activity" element={<RecentActivityPage />} />
          <Route path="/history/earnings" element={<EarningsPage />} />

          {/* Account tab */}
          <Route path="/account" element={<AccountPage />} />
          <Route path="/account/plan" element={<PlanPage />} />

          <Route path="*" element={<Navigate to="/jobs" replace />} />
        </Route>
      </Routes>
    </>
  );
}
