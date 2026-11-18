import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { ChevronRight } from '../../components/Icons';
import { Field, useToast } from '../../components/ui';
import { initials } from '../../lib/format';
import { getPlan } from '../../lib/plans';
import type { BusinessProfile } from '../../types';

type Editable = Pick<BusinessProfile, 'businessName' | 'ownerName' | 'trade' | 'email' | 'phone' | 'serviceArea'>;

export function AccountPage() {
  const { state, updateProfile, resetDemoData } = useStore();
  const toast = useToast();
  const p = state.profile;
  const plan = getPlan(p.planId);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Editable>(p);

  const set = (k: keyof Editable) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = () => {
    if (!form.businessName.trim() || !form.ownerName.trim()) {
      toast('Business and owner name are required');
      return;
    }
    updateProfile(form);
    setEditing(false);
    toast('Profile updated');
  };

  const comingSoon = () => toast('Not built yet. Coming in a later version.');

  return (
    <>
      <PageHeader title="Account" subtitle="Your business profile and settings" />
      <div className="page-body">
        <div className="avatar" aria-hidden>
          {initials(p.ownerName)}
        </div>

        {editing ? (
          <section className="card">
            <div className="row">
              <h2 className="card-title">Edit profile</h2>
              <button type="button" className="link-btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
            <Field label="Business name" htmlFor="p-biz">
              <input id="p-biz" className="input" value={form.businessName} onChange={set('businessName')} />
            </Field>
            <Field label="Your name" htmlFor="p-owner">
              <input id="p-owner" className="input" value={form.ownerName} onChange={set('ownerName')} />
            </Field>
            <Field label="Trade / services" htmlFor="p-trade">
              <input id="p-trade" className="input" value={form.trade} onChange={set('trade')} />
            </Field>
            <Field label="Email" htmlFor="p-email">
              <input id="p-email" className="input" type="email" value={form.email} onChange={set('email')} />
            </Field>
            <Field label="Phone" htmlFor="p-phone">
              <input id="p-phone" className="input" type="tel" value={form.phone} onChange={set('phone')} />
            </Field>
            <Field label="Service area" htmlFor="p-area">
              <input id="p-area" className="input" value={form.serviceArea} onChange={set('serviceArea')} />
            </Field>
            <button type="button" className="btn btn--primary" onClick={save}>
              Save changes
            </button>
          </section>
        ) : (
          <>
            <section className="card" style={{ gap: 4 }}>
              <div className="row">
                <h2 style={{ fontSize: 23, fontWeight: 700 }}>{p.businessName}</h2>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setForm(p);
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
              </div>
              <span style={{ fontSize: 15 }}>{p.ownerName} · Contractor</span>
              <span className="text-sm secondary">{p.trade}</span>
            </section>

            <section className="card card--tight" style={{ padding: 15 }}>
              <div className="line text-md">
                <span className="secondary">Email</span>
                <span className="medium truncate">{p.email}</span>
              </div>
              <div className="line text-md">
                <span className="secondary">Phone</span>
                <span className="medium">{p.phone}</span>
              </div>
              <div className="line text-md">
                <span className="secondary">Service area</span>
                <span className="medium truncate">{p.serviceArea}</span>
              </div>
            </section>
          </>
        )}

        <section className="card list-card" style={{ padding: '0 15px' }}>
          <Link to="/account/plan" className="list-row">
            <span style={{ fontSize: 15, fontWeight: 500 }}>Manage plan</span>
            <span className="text-xs secondary row" style={{ gap: 4 }}>
              {plan.name} · {plan.monthlyQuotes ?? 'Unlimited'} quotes/mo <ChevronRight size={14} />
            </span>
          </Link>
          <button type="button" className="list-row" onClick={comingSoon}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>Payment settings</span>
            <span className="text-xs secondary row" style={{ gap: 4 }}>
              Methods &amp; payouts <ChevronRight size={14} />
            </span>
          </button>
          <button type="button" className="list-row" onClick={comingSoon}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>Notifications</span>
            <span className="text-xs secondary row" style={{ gap: 4 }}>
              Requests &amp; payments <ChevronRight size={14} />
            </span>
          </button>
          <button type="button" className="list-row" onClick={comingSoon}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>Help &amp; support</span>
            <span className="text-xs secondary row" style={{ gap: 4 }}>
              Get in touch <ChevronRight size={14} />
            </span>
          </button>
        </section>

        <button type="button" className="link-btn" style={{ alignSelf: 'center', color: 'var(--danger-text)' }} onClick={() => toast('Sign-in is not connected yet.')}>
          Sign out
        </button>
        <button
          type="button"
          className="link-btn"
          style={{ alignSelf: 'center', color: 'var(--text-muted)', fontSize: 11, fontWeight: 500 }}
          onClick={() => {
            if (window.confirm('Reset all demo data? Any jobs you created will be removed.')) {
              resetDemoData();
              toast('Demo data reset');
            }
          }}
        >
          Reset demo data
        </button>
      </div>
    </>
  );
}
