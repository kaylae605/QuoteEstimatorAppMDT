# Contractor App

The contractor side of the quote estimation app, built from the **Contractor Flow** Figma wireframes.
It's a mobile-first web app built with React, TypeScript and Vite.

## Run it

```bash
npm install
npm run dev        # opens on http://localhost:5173
```

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run TypeScript checks |

## Screens → routes

| Figma frame | Route | File |
| --- | --- | --- |
| Jobs Main | `/jobs` | `src/pages/jobs/JobsPage.tsx` |
| Jobs Create Job Page | `/jobs/new` | `src/pages/jobs/CreateJobPage.tsx` |
| Jobs Create Job Code | `/jobs/:id/code` | `src/pages/jobs/JobCodePage.tsx` |
| Jobs Review Quote (first generated) | `/jobs/:id/review` (before a quote is sent) | `src/pages/jobs/ReviewQuotePage.tsx` |
| Jobs Review Quote (Adjustments) | `/jobs/:id/review` (after a quote is sent) | `src/pages/jobs/ReviewQuotePage.tsx` |
| Jobs Progress Page | `/jobs/:id/progress` | `src/pages/jobs/ProgressPage.tsx` |
| Jobs Progress View Quote History | `/jobs/:id/quotes` | `src/pages/jobs/QuoteHistoryPage.tsx` |
| History Main | `/history` | `src/pages/history/HistoryPage.tsx` |
| History Completed Jobs Page | `/history/completed` | `src/pages/history/CompletedJobsPage.tsx` |
| History Completed Job Specific View Details | `/history/completed/:id` | `src/pages/history/CompletedJobDetailsPage.tsx` |
| History Recent activity page | `/history/activity` | `src/pages/history/RecentActivityPage.tsx` |
| History Earnings & Payments Page | `/history/earnings` | `src/pages/history/EarningsPage.tsx` |
| Account Main | `/account` | `src/pages/account/AccountPage.tsx` |
| Account Plan Page | `/account/plan` | `src/pages/account/PlanPage.tsx` |

## Project layout

```
src/
  main.tsx              App entry (router + providers)
  App.tsx               All routes
  styles.css            Design tokens (colors, radii) + component styles from Figma
  types.ts              Job, Quote, Payment, Activity… data types
  data/
    store.tsx           App state + all actions (create job, send quote, complete, record payment…)
    seed.ts             Demo data
    useJob.tsx          Read :jobId from the URL
  lib/
    estimate.ts         Mock AI estimate (replace with the real AI service)
    jobs.ts             Job helpers: totals, amount due, status pills
    plans.ts            Plans, job categories, default checklist
    format.ts           Money/date formatting
    image.ts            Resize uploaded photos
  components/           Layout (header, bottom nav), line items, pills, photos, toasts
  pages/
    jobs/  history/  account/
```

## How the job lifecycle works

`awaiting_photos` → customer uploads photos with their code → `needs_quote` (AI estimate ready)
→ contractor sends quote → `quote_sent` → customer approves → `approved` (Scheduled / In progress)
→ contractor marks complete → `completed` → record payment → Paid

Adjustments can be sent from `quote_sent` or `approved`. Each one becomes a new quote version (v2, v3…).

## What's mocked (no backend yet)

- **Data** is saved in the browser's localStorage. To clear it, use **Account → Reset demo data**.
  To connect a real API, keep the action names in `src/data/store.tsx` and swap each body for an API call.
- **AI estimate**: `src/lib/estimate.ts` returns a plausible estimate based on the job category.
- **The customer side** isn't connected, so two dashed **"Demo only"** buttons stand in for the customer:
  *Simulate customer photos* on the Job Code screen and *Simulate approval* on the Progress screen.
  Remove them once the customer web link exists.
- **Customer photos** in the demo data are placeholders. Photos you attach yourself are real (resized, stored locally).
- **Plans/pricing** in `src/lib/plans.ts` are placeholders. Billing, payment settings, notifications, help and sign-in show a "not built yet" message.
