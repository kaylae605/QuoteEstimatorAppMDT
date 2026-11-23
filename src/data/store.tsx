import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  ActivityEvent,
  AdjustmentReason,
  AppState,
  BusinessProfile,
  CostItem,
  Customer,
  Job,
  LineItem,
  PaymentMethod,
  PlanId,
} from '../types';
import { createSeedState } from './seed';
import { uid } from '../lib/format';
import { generateJobCode, latestSentQuote, nextVersion, sumItems } from '../lib/jobs';
import { generateAiEstimate } from '../lib/estimate';
import { DEFAULT_CHECKLIST } from '../lib/plans';

/**
 * App state store. Everything is kept in React state and persisted to
 * localStorage so the prototype behaves like a real app between reloads.
 *
 * To connect a backend later, keep these action names and replace each
 * body with an API call (then refresh state from the response).
 */

const STORAGE_KEY = 'contractor-app:v1';

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {
    /* ignore corrupt storage */
  }
  return createSeedState();
}

export interface NewJobInput {
  title: string;
  category: string;
  scope: string;
  customer: Customer;
  startDate?: string;
  targetEndDate?: string;
  assignedTo?: string;
  internalNotes?: string;
}

interface Actions {
  createJob(input: NewJobInput): Job;
  /** Demo helper: what the customer-side app will do once photos are uploaded. */
  simulateCustomerPhotos(jobId: number): void;
  /** Customer submitted photos through their private link. */
  submitCustomerPhotos(jobId: number, photos: string[], note?: string): void;
  sendInitialQuote(jobId: number, items: LineItem[], note?: string): void;
  sendAdjustment(jobId: number, items: LineItem[], reason: AdjustmentReason | undefined, note?: string, photos?: string[]): void;
  /** Demo helper: what happens when the customer approves on their side. */
  simulateCustomerApproval(jobId: number): void;
  setChecklist(jobId: number, checklist: Job['checklist']): void;
  toggleChecklistItem(jobId: number, itemId: string): void;
  addCompletionPhoto(jobId: number, dataUrl: string): void;
  removeCompletionPhoto(jobId: number, index: number): void;
  completeJob(jobId: number, note?: string): void;
  recordPayment(jobId: number, amount: number, method: PaymentMethod): void;
  updateCosts(jobId: number, costs: CostItem[]): void;
  updateProfile(patch: Partial<BusinessProfile>): void;
  setPlan(planId: PlanId): void;
  resetDemoData(): void;
}

interface Store extends Actions {
  state: AppState;
  getJob(id: number): Job | undefined;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);

  useEffect(() => {
    try {
      const next = JSON.stringify(state);
      if (localStorage.getItem(STORAGE_KEY) !== next) localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      console.warn('Could not save state (storage full?)', e);
    }
  }, [state]);

  // Another tab (the customer link) writes the same storage key. Pick that up
  // without making the contractor reload.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        setState(JSON.parse(event.newValue) as AppState);
      } catch {
        /* ignore corrupt storage */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const stateRef = useRef(state);
  stateRef.current = state;

  type EventInput = Omit<ActivityEvent, 'id' | 'jobId'>;
  /** Update one job and append any activity events in a single state change. */
  const updateJob = useCallback(
    (jobId: number, fn: (job: Job) => Job | [Job, EventInput[]]) =>
      setState((s) => {
        const job = s.jobs.find((j) => j.id === jobId);
        if (!job) return s;
        const out = fn(job);
        const [next, events] = Array.isArray(out) ? out : [out, [] as EventInput[]];
        return {
          ...s,
          jobs: s.jobs.map((j) => (j.id === jobId ? next : j)),
          activity: [...s.activity, ...events.map((e) => ({ id: uid(), jobId, ...e }))],
        };
      }),
    [],
  );

  const actions = useMemo<Actions>(() => {
    const now = () => new Date().toISOString();
    return {
      createJob(input) {
        const s = stateRef.current;
        const id = Math.max(1000, ...s.jobs.map((j) => j.id)) + 1;
        const job: Job = {
          id,
          code: generateJobCode(s.jobs.map((j) => j.code)),
          ...input,
          status: 'awaiting_photos',
          createdAt: now(),
          customerPhotos: [],
          quotes: [],
          checklist: DEFAULT_CHECKLIST.map((label) => ({ id: uid(), label, done: false })),
          completionPhotos: [],
          payments: [],
          costs: [{ id: uid(), label: 'Materials', amount: 0 }],
        };
        setState((prev) => ({
          ...prev,
          jobs: [...prev.jobs, job],
          activity: [...prev.activity, { id: uid(), jobId: id, type: 'job_created', at: now() }],
        }));
        return job;
      },

      simulateCustomerPhotos(jobId) {
        updateJob(jobId, (j) => {
          const photos = ['placeholder:1', 'placeholder:2', 'placeholder:3'];
          const ai = generateAiEstimate(j, photos.length);
          return [
            {
              ...j,
              status: 'needs_quote',
              customerPhotos: photos,
              aiEstimate: ai,
              quotes: [{ id: uid(), version: 1, kind: 'ai_draft', total: ai.total, lineItems: ai.lineItems, createdAt: ai.createdAt }],
            },
            [
              { type: 'photos_received', at: now(), detail: `${photos.length} photos` },
              { type: 'ai_estimate', at: now(), amount: ai.total, version: 1, detail: `Based on ${photos.length} photos` },
            ],
          ];
        });
      },

      submitCustomerPhotos(jobId, photos, note) {
        if (photos.length === 0) return;
        updateJob(jobId, (j) => {
          if (j.status !== 'awaiting_photos') return j;
          const ai = generateAiEstimate(j, photos.length);
          const trimmed = note?.trim();
          return [
            {
              ...j,
              status: 'needs_quote',
              customerPhotos: photos,
              customerNote: trimmed || undefined,
              aiEstimate: ai,
              quotes: [{ id: uid(), version: 1, kind: 'ai_draft', total: ai.total, lineItems: ai.lineItems, createdAt: ai.createdAt }],
            },
            [
              { type: 'photos_received', at: now(), detail: `${photos.length} photos` },
              { type: 'ai_estimate', at: now(), amount: ai.total, version: 1, detail: `Based on ${photos.length} photos` },
            ],
          ];
        });
      },

      sendInitialQuote(jobId, items, note) {
        const total = sumItems(items);
        updateJob(jobId, (j) => [
          {
            ...j,
            status: 'quote_sent',
            quotes: [...j.quotes, { id: uid(), version: 1, kind: 'sent', total, lineItems: items, createdAt: now(), note }],
          },
          [{ type: 'quote_sent', at: now(), amount: total, version: 1 }],
        ]);
      },

      sendAdjustment(jobId, items, reason, note, photos) {
        const total = sumItems(items);
        updateJob(jobId, (j) => {
          const version = nextVersion(j);
          return [
            {
              ...j,
              status: 'quote_sent',
              quotes: [
                ...j.quotes,
                {
                  id: uid(),
                  version,
                  kind: 'adjustment',
                  total,
                  lineItems: items,
                  createdAt: now(),
                  reason,
                  note,
                  photos: photos?.length ? photos : undefined,
                  previousTotal: latestSentQuote(j)?.total,
                },
              ],
            },
            [{ type: 'quote_updated', at: now(), amount: total, version, detail: reason }],
          ];
        });
      },

      simulateCustomerApproval(jobId) {
        updateJob(jobId, (j) => {
          const last = latestSentQuote(j);
          if (!last) return j;
          return [
            { ...j, status: 'approved', quotes: [...j.quotes, { ...last, id: uid(), kind: 'accepted', createdAt: now() }] },
            [{ type: 'quote_accepted', at: now(), amount: last.total, version: last.version }],
          ];
        });
      },

      setChecklist(jobId, checklist) {
        updateJob(jobId, (j) => ({ ...j, checklist }));
      },

      toggleChecklistItem(jobId, itemId) {
        updateJob(jobId, (j) => ({
          ...j,
          checklist: j.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
        }));
      },

      addCompletionPhoto(jobId, dataUrl) {
        updateJob(jobId, (j) => ({ ...j, completionPhotos: [...j.completionPhotos, dataUrl] }));
      },

      removeCompletionPhoto(jobId, index) {
        updateJob(jobId, (j) => ({ ...j, completionPhotos: j.completionPhotos.filter((_, i) => i !== index) }));
      },

      completeJob(jobId, note) {
        updateJob(jobId, (j) => [
          { ...j, status: 'completed', completedAt: now(), completionNote: note },
          [{ type: 'job_completed', at: now(), amount: latestSentQuote(j)?.total }],
        ]);
      },

      recordPayment(jobId, amount, method) {
        updateJob(jobId, (j) => [
          { ...j, payments: [...j.payments, { id: uid(), amount, method, receivedAt: now() }] },
          [{ type: 'payment_received', at: now(), amount, detail: method }],
        ]);
      },

      updateCosts(jobId, costs) {
        updateJob(jobId, (j) => ({ ...j, costs }));
      },

      updateProfile(patch) {
        setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
      },

      setPlan(planId) {
        setState((s) => ({ ...s, profile: { ...s.profile, planId } }));
      },

      resetDemoData() {
        setState(createSeedState());
      },
    };
  }, [updateJob]);

  const store = useMemo<Store>(
    () => ({ state, getJob: (id: number) => state.jobs.find((j) => j.id === id), ...actions }),
    [state, actions],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
