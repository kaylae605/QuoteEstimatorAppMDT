// Core domain types for the contractor side of the app.
// When a real backend exists, these should mirror the API response shapes.

export type JobStatus =
  | 'awaiting_photos' // job created, waiting for the customer to upload photos via their link
  | 'needs_quote' // customer photos in, AI estimate ready, contractor must review + send
  | 'quote_sent' // a quote (initial or adjustment) is waiting on customer approval
  | 'approved' // customer approved the latest quote, work is scheduled / in progress
  | 'completed'; // contractor marked the job complete

export interface Customer {
  name: string;
  phone: string;
  email?: string;
  address: string;
}

export interface LineItem {
  id: string;
  label: string;
  amount: number;
  /** Shown with a "New" pill when added during an adjustment. */
  isNew?: boolean;
}

export type QuoteKind = 'ai_draft' | 'sent' | 'adjustment' | 'accepted';

export interface QuoteVersion {
  id: string;
  version: number;
  kind: QuoteKind;
  total: number;
  lineItems: LineItem[];
  createdAt: string; // ISO
  note?: string;
  reason?: AdjustmentReason;
  /** Photos attached to an adjustment to back up the change. */
  photos?: string[];
  /** For adjustments: the previous total this replaced. */
  previousTotal?: number;
}

export type AdjustmentReason = 'Extra scope found' | 'Material costs' | 'Extra labor' | 'Other';

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export type PaymentMethod = 'Card' | 'Cash' | 'Check' | 'Bank transfer';

export interface Payment {
  id: string;
  amount: number;
  method: PaymentMethod;
  receivedAt: string; // ISO
}

export interface CostItem {
  id: string;
  label: string;
  amount: number;
}

export interface AiEstimate {
  total: number;
  lineItems: LineItem[];
  photoCount: number;
  createdAt: string;
}

export interface Job {
  id: number; // human-facing job number, e.g. 1042
  code: string; // unique token used in the customer upload link
  title: string;
  category: string;
  scope: string;
  customer: Customer;
  startDate?: string; // yyyy-mm-dd
  targetEndDate?: string; // yyyy-mm-dd
  assignedTo?: string;
  internalNotes?: string;
  status: JobStatus;
  createdAt: string;
  customerPhotos: string[];
  /** Optional note the customer wrote when they sent photos. */
  customerNote?: string;
  aiEstimate?: AiEstimate;
  quotes: QuoteVersion[];
  checklist: ChecklistItem[];
  completionPhotos: string[];
  completionNote?: string;
  completedAt?: string;
  payments: Payment[];
  costs: CostItem[];
}

export type ActivityType =
  | 'job_created'
  | 'photos_received'
  | 'ai_estimate'
  | 'quote_sent'
  | 'quote_updated'
  | 'quote_accepted'
  | 'job_completed'
  | 'payment_received';

export interface ActivityEvent {
  id: string;
  jobId: number;
  type: ActivityType;
  at: string; // ISO
  amount?: number;
  version?: number;
  detail?: string;
}

export type PlanId = 'starter' | 'pro' | 'business';

export interface Plan {
  id: PlanId;
  name: string;
  monthlyPrice: number;
  monthlyQuotes: number | null; // null = unlimited
  blurb: string;
}

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  trade: string;
  email: string;
  phone: string;
  serviceArea: string;
  planId: PlanId;
  teamMembers: string[];
}

export interface AppState {
  profile: BusinessProfile;
  jobs: Job[];
  activity: ActivityEvent[];
}
