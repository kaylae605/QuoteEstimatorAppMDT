import type {
  ActivityEvent,
  AppState,
  ChecklistItem,
  Customer,
  Job,
  JobStatus,
  LineItem,
  PaymentMethod,
  QuoteVersion,
  AdjustmentReason,
} from '../types';
import { DEFAULT_CHECKLIST } from '../lib/plans';

/**
 * Demo data so every screen has something to show.
 * Remove (or replace with an API fetch) once a backend exists.
 */

type Items = [label: string, amount: number][];

interface SeedJob {
  id: number;
  code: string;
  title: string;
  category: string;
  scope: string;
  customer: Customer;
  status: JobStatus;
  createdAt: string;
  photosAt?: string;
  photoCount?: number;
  ai?: { items: Items; at: string };
  quotes?: { kind: 'sent' | 'adjustment'; items: Items; at: string; reason?: AdjustmentReason; note?: string }[];
  acceptedAt?: string;
  startDate?: string;
  checklist?: [string, boolean][];
  completedAt?: string;
  payments?: [amount: number, method: PaymentMethod, at: string][];
  costs?: Items;
}

let n = 0;
const sid = (p: string) => `${p}${++n}`;
const toItems = (items: Items): LineItem[] => items.map(([label, amount]) => ({ id: sid('li'), label, amount }));
const total = (items: Items) => items.reduce((s, [, a]) => s + a, 0);

function build(s: SeedJob): { job: Job; events: ActivityEvent[] } {
  const events: ActivityEvent[] = [];
  const ev = (e: Omit<ActivityEvent, 'id' | 'jobId'>) => events.push({ id: sid('ev'), jobId: s.id, ...e });

  ev({ type: 'job_created', at: s.createdAt });
  const photoCount = s.photoCount ?? (s.photosAt ? 3 : 0);
  if (s.photosAt) ev({ type: 'photos_received', at: s.photosAt, detail: `${photoCount} photos` });

  const quotes: QuoteVersion[] = [];
  if (s.ai) {
    quotes.push({
      id: sid('q'),
      version: 1,
      kind: 'ai_draft',
      total: total(s.ai.items),
      lineItems: toItems(s.ai.items),
      createdAt: s.ai.at,
    });
    ev({ type: 'ai_estimate', at: s.ai.at, amount: total(s.ai.items), version: 1, detail: `Based on ${photoCount} photos` });
  }
  let version = 0;
  let prev: number | undefined;
  for (const q of s.quotes ?? []) {
    version += 1;
    const t = total(q.items);
    quotes.push({
      id: sid('q'),
      version,
      kind: q.kind,
      total: t,
      lineItems: toItems(q.items),
      createdAt: q.at,
      reason: q.reason,
      note: q.note,
      previousTotal: q.kind === 'adjustment' ? prev : undefined,
    });
    ev({ type: q.kind === 'sent' ? 'quote_sent' : 'quote_updated', at: q.at, amount: t, version, detail: q.reason });
    prev = t;
  }
  if (s.acceptedAt) {
    const last = quotes.at(-1)!;
    quotes.push({ ...last, id: sid('q'), kind: 'accepted', createdAt: s.acceptedAt, lineItems: last.lineItems.map((li) => ({ ...li })) });
    ev({ type: 'quote_accepted', at: s.acceptedAt, amount: last.total, version: last.version });
  }
  if (s.completedAt) ev({ type: 'job_completed', at: s.completedAt, amount: prev });
  const payments = (s.payments ?? []).map(([amount, method, at]) => {
    ev({ type: 'payment_received', at, amount, detail: method });
    return { id: sid('pay'), amount, method, receivedAt: at };
  });

  const checklist: ChecklistItem[] = (s.checklist ?? DEFAULT_CHECKLIST.map((l) => [l, !!s.completedAt] as [string, boolean])).map(
    ([label, done]) => ({ id: sid('c'), label, done }),
  );

  const job: Job = {
    id: s.id,
    code: s.code,
    title: s.title,
    category: s.category,
    scope: s.scope,
    customer: s.customer,
    status: s.status,
    createdAt: s.createdAt,
    startDate: s.startDate,
    assignedTo: 'Jordan Miller',
    customerPhotos: Array.from({ length: photoCount }, (_, i) => `placeholder:${i + 1}`),
    aiEstimate: s.ai
      ? { total: total(s.ai.items), lineItems: toItems(s.ai.items), photoCount, createdAt: s.ai.at }
      : undefined,
    quotes,
    checklist,
    completionPhotos: s.completedAt ? ['placeholder:before', 'placeholder:after'] : [],
    completedAt: s.completedAt,
    payments,
    costs: toItems(s.costs ?? [['Materials', 0]]),
  };
  return { job, events };
}

const seeds: SeedJob[] = [
  {
    id: 1039,
    code: '318504',
    title: 'Faucet replacement',
    category: 'Plumbing',
    scope: 'Replace leaking kitchen faucet with customer-supplied fixture.',
    customer: { name: 'Alex Kim', phone: '(512) 555-0182', email: 'alex.kim@example.com', address: '88 Cedar Ln, Austin, TX 78704' },
    status: 'completed',
    createdAt: '2026-10-17T10:05:00',
    photosAt: '2026-10-17T18:20:00',
    ai: { items: [['Labor (3h × $65)', 195], ['Materials', 195], ['Trip fee', 40]], at: '2026-10-18T08:00:00' },
    quotes: [{ kind: 'sent', items: [['Labor (3h × $65)', 195], ['Materials', 215], ['Trip fee', 40]], at: '2026-10-18T09:10:00' }],
    acceptedAt: '2026-10-18T13:45:00',
    completedAt: '2026-10-20T15:30:00',
    payments: [[450, 'Card', '2026-10-20T16:02:00']],
    costs: [['Materials', 160], ['Disposal / fees', 20]],
  },
  {
    id: 1040,
    code: '552917',
    title: 'Bathroom pipe repair',
    category: 'Plumbing',
    scope: 'Repair burst supply line under bathroom vanity and patch drywall.',
    customer: { name: 'Sofia Martinez', phone: '(512) 555-0117', address: '1207 Willow Ave, Austin, TX 78702' },
    status: 'completed',
    createdAt: '2026-10-18T08:40:00',
    photosAt: '2026-10-18T12:00:00',
    ai: { items: [['Labor (6h × $65)', 390], ['Materials', 470], ['Trip fee', 40]], at: '2026-10-19T07:55:00' },
    quotes: [{ kind: 'sent', items: [['Labor (6h × $65)', 390], ['Materials', 530], ['Trip fee', 40]], at: '2026-10-19T09:30:00' }],
    acceptedAt: '2026-10-19T11:10:00',
    completedAt: '2026-10-21T17:00:00',
    costs: [['Materials', 310], ['Subcontractor labor', 0], ['Disposal / fees', 25]],
  },
  {
    id: 1041,
    code: '640283',
    title: 'Drain replacement',
    category: 'Plumbing',
    scope: 'Replace corroded main bathroom drain and P-trap.',
    customer: { name: 'Daniel Reed', phone: '(512) 555-0164', email: 'dreed@example.com', address: '45 Ridge Rd, Austin, TX 78745' },
    status: 'completed',
    createdAt: '2026-10-19T14:00:00',
    photosAt: '2026-10-19T19:30:00',
    ai: { items: [['Labor (5h × $65)', 325], ['Materials', 335], ['Trip fee', 40]], at: '2026-10-20T08:10:00' },
    quotes: [{ kind: 'sent', items: [['Labor (5h × $65)', 325], ['Materials', 375], ['Trip fee', 40]], at: '2026-10-20T10:00:00' }],
    acceptedAt: '2026-10-20T12:30:00',
    completedAt: '2026-10-22T16:15:00',
    payments: [[740, 'Check', '2026-10-23T10:20:00']],
    costs: [['Materials', 290], ['Disposal / fees', 30]],
  },
  {
    id: 1042,
    code: '742816',
    title: 'Kitchen sink leak',
    category: 'Plumbing',
    scope: 'Leak under kitchen sink. Inspect and repair drain assembly and supply lines.',
    customer: { name: 'Maria Lopez', phone: '(512) 555-0199', email: 'maria.lopez@example.com', address: '24 Oak Street, Austin, TX 78701' },
    status: 'completed',
    createdAt: '2026-10-21T16:00:00',
    photosAt: '2026-10-21T20:45:00',
    ai: { items: [['Labor (5h × $65)', 325], ['Materials', 115], ['Trip fee', 40]], at: '2026-10-22T08:00:00' },
    quotes: [
      { kind: 'sent', items: [['Labor (5h × $65)', 325], ['Materials', 195], ['Trip fee', 40]], at: '2026-10-22T16:12:00' },
      {
        kind: 'adjustment',
        items: [['Labor (5h × $65)', 325], ['Materials', 155], ['Trip fee', 40]],
        at: '2026-10-23T09:05:00',
        reason: 'Material costs',
        note: 'Found a cheaper replacement trap assembly.',
      },
    ],
    acceptedAt: '2026-10-23T11:40:00',
    completedAt: '2026-10-24T14:00:00',
    payments: [[520, 'Card', '2026-10-24T15:10:00']],
    costs: [['Materials', 215], ['Subcontractor labor', 125], ['Disposal / fees', 40]],
  },
  {
    id: 1043,
    code: '904127',
    title: 'Bathroom renovation',
    category: 'Renovation',
    scope: 'Full guest bathroom remodel: new tile, vanity, toilet and shower valve.',
    customer: { name: 'James Wilson', phone: '(512) 555-0131', email: 'jwilson@example.com', address: '310 Pecan St, Austin, TX 78703' },
    status: 'approved',
    createdAt: '2026-10-26T09:00:00',
    photosAt: '2026-10-26T18:00:00',
    photoCount: 4,
    ai: { items: [['Labor (40h × $65)', 2600], ['Materials', 1910], ['Trip fee', 40]], at: '2026-10-27T08:00:00' },
    quotes: [
      {
        kind: 'sent',
        items: [['Labor (40h × $65)', 2600], ['Materials', 2050], ['Disposal', 110], ['Trip fee', 40]],
        at: '2026-10-28T10:30:00',
      },
    ],
    acceptedAt: '2026-10-29T19:15:00',
    startDate: '2026-11-02',
    checklist: [
      ['Demo old fixtures', true],
      ['Rough-in plumbing', true],
      ['Waterproofing', true],
      ['Tile install', false],
      ['Fixtures installed', false],
      ['Customer walkthrough done', false],
    ],
    payments: [[1600, 'Bank transfer', '2026-11-02T08:30:00']],
  },
  {
    id: 1044,
    code: '271958',
    title: 'Toilet replacement',
    category: 'Plumbing',
    scope: 'Swap cracked toilet for new low-flow model.',
    customer: { name: 'Robert Chen', phone: '(512) 555-0153', address: '9 Juniper Ct, Austin, TX 78731' },
    status: 'completed',
    createdAt: '2026-11-03T11:00:00',
    photosAt: '2026-11-03T15:00:00',
    ai: { items: [['Labor (2h × $65)', 130], ['Materials', 210], ['Trip fee', 40]], at: '2026-11-04T08:00:00' },
    quotes: [{ kind: 'sent', items: [['Labor (2h × $65)', 130], ['Materials', 210], ['Trip fee', 40]], at: '2026-11-04T09:00:00' }],
    acceptedAt: '2026-11-04T12:00:00',
    completedAt: '2026-11-06T13:00:00',
    payments: [[380, 'Card', '2026-11-06T13:30:00']],
    costs: [['Materials', 185], ['Disposal / fees', 25]],
  },
  {
    id: 1045,
    code: '486302',
    title: 'Outdoor spigot repair',
    category: 'Plumbing',
    scope: 'Replace frozen/cracked hose bib on north wall.',
    customer: { name: 'Lena Park', phone: '(512) 555-0108', address: '702 Elm St, Austin, TX 78705' },
    status: 'completed',
    createdAt: '2026-11-09T10:00:00',
    photosAt: '2026-11-09T12:00:00',
    photoCount: 2,
    ai: { items: [['Labor (2h × $65)', 130], ['Materials', 70], ['Trip fee', 40]], at: '2026-11-10T08:00:00' },
    quotes: [{ kind: 'sent', items: [['Labor (2h × $65)', 130], ['Materials', 70], ['Trip fee', 40]], at: '2026-11-10T09:00:00' }],
    acceptedAt: '2026-11-10T17:00:00',
    completedAt: '2026-11-13T11:30:00',
    costs: [['Materials', 55]],
  },
  {
    id: 1046,
    code: '835160',
    title: 'Deck repairs',
    category: 'Carpentry',
    scope: 'Replace rotted deck boards and two joists, re-secure railing.',
    customer: { name: 'Emma Carter', phone: '(512) 555-0176', email: 'emma.carter@example.com', address: '1550 Barton Hills Dr, Austin, TX 78704' },
    status: 'approved',
    createdAt: '2026-11-09T09:30:00',
    photosAt: '2026-11-09T21:00:00',
    ai: { items: [['Labor (18h × $65)', 1170], ['Materials', 1070], ['Trip fee', 40]], at: '2026-11-10T08:30:00' },
    quotes: [{ kind: 'sent', items: [['Labor (18h × $65)', 1170], ['Lumber & hardware', 1190], ['Trip fee', 40]], at: '2026-11-11T10:00:00' }],
    acceptedAt: '2026-11-12T08:15:00',
    startDate: '2026-12-01',
  },
  {
    id: 1047,
    code: '193746',
    title: 'Water heater replacement',
    category: 'Plumbing',
    scope: '40-gal gas water heater leaking at base. Replace with like-for-like unit and haul away old one.',
    customer: { name: 'Priya Shah', phone: '(512) 555-0122', email: 'priya.shah@example.com', address: '418 Riverside Dr, Austin, TX 78741' },
    status: 'needs_quote',
    createdAt: '2026-11-16T13:00:00',
    photosAt: '2026-11-17T09:40:00',
    ai: { items: [['Labor (6h × $65)', 390], ['Materials', 1050], ['Trip fee', 40]], at: '2026-11-17T09:41:00' },
  },
  {
    id: 1048,
    code: '507381',
    title: 'Garbage disposal install',
    category: 'Plumbing',
    scope: 'Install new 3/4 HP garbage disposal; customer has unit.',
    customer: { name: 'Kevin Brooks', phone: '(512) 555-0140', address: '63 Mesa Dr, Austin, TX 78759' },
    status: 'awaiting_photos',
    createdAt: '2026-11-18T09:30:00',
  },
];

export function createSeedState(): AppState {
  n = 0;
  const built = seeds.map(build);
  return {
    profile: {
      businessName: 'Miller Plumbing',
      ownerName: 'Jordan Miller',
      trade: 'Residential plumbing & repairs',
      email: 'jordan@millerplumbing.com',
      phone: '(512) 555-0148',
      serviceArea: 'Austin, TX · Within 25 miles',
      planId: 'pro',
      teamMembers: ['Jordan Miller', 'Chris Ortega', 'Sam Patel'],
    },
    jobs: built.map((b) => b.job),
    activity: built.flatMap((b) => b.events),
  };
}
