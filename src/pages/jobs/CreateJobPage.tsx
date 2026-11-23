import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Field } from '../../components/ui';
import { JOB_CATEGORIES } from '../../lib/plans';

const empty = {
  title: '',
  category: '',
  scope: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  startDate: '',
  targetEndDate: '',
  assignedTo: '',
  internalNotes: '',
};
type Form = typeof empty;
type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.title.trim()) e.title = 'Add a job title';
  if (!f.category) e.category = 'Pick a category';
  if (!f.scope.trim()) e.scope = 'Describe the work';
  if (!f.name.trim()) e.name = 'Add the customer name';
  if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number';
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
  if (!f.address.trim()) e.address = 'Add the job site address';
  if (f.startDate && f.targetEndDate && f.targetEndDate < f.startDate) e.targetEndDate = 'End date is before the start';
  return e;
}

export function CreateJobPage() {
  const { state, createJob } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  const set = (key: keyof Form) => (e: { target: { value: string } }) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    if (submitted) setErrors(validate(next));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    const job = createJob({
      title: form.title.trim(),
      category: form.category,
      scope: form.scope.trim(),
      customer: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        address: form.address.trim(),
      },
      startDate: form.startDate || undefined,
      targetEndDate: form.targetEndDate || undefined,
      assignedTo: form.assignedTo || undefined,
      internalNotes: form.internalNotes.trim() || undefined,
    });
    navigate(`/jobs/${job.id}/link`, { replace: true });
  };

  return (
    <>
      <PageHeader title="Create Job" subtitle="Enter details to get a customer link" back="/jobs" />
      <form className="page-body" style={{ gap: 20 }} onSubmit={onSubmit} noValidate>
        <section className="card" style={{ gap: 12 }}>
          <div className="row text-sm">
            <span className="medium">Job ID</span>
            <span className="secondary">Assigned automatically</span>
          </div>
          <p className="text-sm secondary">Once created, share the link with your customer so they can upload photos and view their quote.</p>
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <div className="stack" style={{ gap: 3 }}>
            <h2 className="section-title">Job details</h2>
            <span className="text-xs muted">* Required fields</span>
          </div>
          <Field label="Job title *" error={errors.title} htmlFor="f-title">
            <input id="f-title" className="input" placeholder="e.g. Bathroom renovation" value={form.title} onChange={set('title')} />
          </Field>
          <Field label="Category *" error={errors.category} htmlFor="f-category">
            <select id="f-category" className="select" value={form.category} onChange={set('category')}>
              <option value="" disabled>
                Select a category
              </option>
              {JOB_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Scope of work *" error={errors.scope} htmlFor="f-scope">
            <textarea
              id="f-scope"
              className="textarea"
              placeholder="Describe the work, materials and deliverables."
              value={form.scope}
              onChange={set('scope')}
            />
          </Field>
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <h2 className="section-title">Customer &amp; job site</h2>
          <Field label="Customer name *" error={errors.name} htmlFor="f-name">
            <input id="f-name" className="input" placeholder="Full name or company" autoComplete="off" value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Phone number *" error={errors.phone} htmlFor="f-phone">
            <input id="f-phone" className="input" type="tel" placeholder="Customer phone number" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Email · optional" error={errors.email} htmlFor="f-email">
            <input id="f-email" className="input" type="email" placeholder="customer@example.com" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Job site address *" error={errors.address} htmlFor="f-address">
            <input id="f-address" className="input" placeholder="Street address, city and ZIP code" value={form.address} onChange={set('address')} />
          </Field>
        </section>

        <section className="stack" style={{ gap: 12 }}>
          <div className="stack" style={{ gap: 3 }}>
            <h2 className="section-title">Planning</h2>
            <span className="text-xs muted">Add now or update these details later.</span>
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            <Field label="Start date · optional" htmlFor="f-startDate">
              <input id="f-startDate" className="input" type="date" value={form.startDate} onChange={set('startDate')} />
            </Field>
            <Field label="Target end · optional" error={errors.targetEndDate} htmlFor="f-targetEndDate">
              <input id="f-targetEndDate" className="input" type="date" value={form.targetEndDate} onChange={set('targetEndDate')} />
            </Field>
          </div>
          <Field label="Assigned to · optional" htmlFor="f-assignedTo">
            <select id="f-assignedTo" className="select" value={form.assignedTo} onChange={set('assignedTo')}>
              <option value="">Select team member</option>
              {state.profile.teamMembers.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Internal notes · optional" htmlFor="f-internalNotes">
            <textarea
              id="f-internalNotes"
              className="textarea"
              placeholder="Access instructions, site conditions or special requirements."
              value={form.internalNotes}
              onChange={set('internalNotes')}
            />
          </Field>
        </section>

        <button type="submit" className="btn btn--primary" style={{ height: 48 }}>
          Create job &amp; generate link
        </button>
      </form>
    </>
  );
}
